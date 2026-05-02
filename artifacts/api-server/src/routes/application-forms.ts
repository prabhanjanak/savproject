import { Router } from "express";
import { eq, desc } from "drizzle-orm";
import { db, applicationFormsTable, applicationSubmissionsTable, programsTable, candidatesTable, candidatePreferencesTable, specialitiesTable } from "@workspace/db";
import { requireAuth, requireRole } from "../middleware/auth";
import { randomBytes } from "crypto";

const router: Router = Router();

function generateToken(): string {
  return randomBytes(16).toString("hex");
}

router.get(
  "/application-forms",
  requireAuth,
  requireRole("super_admin", "program_admin", "central_exam_coordinator"),
  async (_req, res) => {
    const forms = await db
      .select()
      .from(applicationFormsTable)
      .orderBy(desc(applicationFormsTable.createdAt));
    const programs = await db.select().from(programsTable);
    const submissions = await db.select().from(applicationSubmissionsTable);

    const out = forms.map((f) => {
      const prog = programs.find((p) => p.id === f.programId);
      const subs = submissions.filter((s) => s.formId === f.id);
      return {
        ...f,
        programName: prog?.name ?? null,
        submissionCount: subs.length,
        pendingCount: subs.filter((s) => s.status === "pending").length,
      };
    });
    res.json(out);
  }
);

router.post(
  "/application-forms",
  requireAuth,
  requireRole("super_admin", "program_admin", "central_exam_coordinator"),
  async (req, res) => {
    const { programId, title, description, deadline } = req.body as {
      programId: number; title: string; description?: string; deadline?: string;
    };
    if (!programId || !title) return res.status(400).json({ error: "programId and title required" });

    const token = generateToken();
    const [form] = await db.insert(applicationFormsTable).values({
      token,
      programId,
      title,
      description: description ?? null,
      deadline: deadline ? new Date(deadline) : null,
      isActive: true,
      createdBy: req.user!.userId,
    }).returning();
    res.status(201).json(form);
  }
);

router.patch(
  "/application-forms/:id",
  requireAuth,
  requireRole("super_admin", "program_admin", "central_exam_coordinator"),
  async (req, res) => {
    const id = Number(req.params.id);
    const { isActive, deadline, title, description } = req.body as {
      isActive?: boolean; deadline?: string | null; title?: string; description?: string;
    };
    const updates: Partial<typeof applicationFormsTable.$inferInsert> = {};
    if (isActive !== undefined) updates.isActive = isActive;
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (deadline !== undefined) updates.deadline = deadline ? new Date(deadline) : null;

    const [updated] = await db
      .update(applicationFormsTable)
      .set(updates)
      .where(eq(applicationFormsTable.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: "Form not found" });
    res.json(updated);
  }
);

router.get(
  "/application-forms/:id/submissions",
  requireAuth,
  requireRole("super_admin", "program_admin", "central_exam_coordinator"),
  async (req, res) => {
    const formId = Number(req.params.id);
    const subs = await db
      .select()
      .from(applicationSubmissionsTable)
      .where(eq(applicationSubmissionsTable.formId, formId))
      .orderBy(desc(applicationSubmissionsTable.submittedAt));
    res.json(subs);
  }
);

router.patch(
  "/application-forms/submissions/:id",
  requireAuth,
  requireRole("super_admin", "program_admin", "central_exam_coordinator"),
  async (req, res) => {
    const id = Number(req.params.id);
    const { status, reviewNotes } = req.body as { status?: string; reviewNotes?: string };
    const updates: Partial<typeof applicationSubmissionsTable.$inferInsert> = {};
    if (status) updates.status = status;
    if (reviewNotes !== undefined) updates.reviewNotes = reviewNotes;
    updates.reviewedAt = new Date();

    const [updated] = await db
      .update(applicationSubmissionsTable)
      .set(updates)
      .where(eq(applicationSubmissionsTable.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: "Submission not found" });
    res.json(updated);
  }
);

router.post(
  "/application-forms/submissions/:id/approve",
  requireAuth,
  requireRole("super_admin", "program_admin", "central_exam_coordinator"),
  async (req, res) => {
    const id = Number(req.params.id);
    const [sub] = await db
      .select()
      .from(applicationSubmissionsTable)
      .where(eq(applicationSubmissionsTable.id, id));
    if (!sub) return res.status(404).json({ error: "Submission not found" });

    const form = await db
      .select()
      .from(applicationFormsTable)
      .where(eq(applicationFormsTable.id, sub.formId));
    const programId = form[0]?.programId ?? 1;

    const existing = await db
      .select()
      .from(candidatesTable)
      .where(eq(candidatesTable.email, sub.email));
    if (existing.length > 0) {
      await db
        .update(applicationSubmissionsTable)
        .set({ status: "approved", reviewedAt: new Date() })
        .where(eq(applicationSubmissionsTable.id, id));
      return res.json({ message: "Candidate already exists", candidateId: existing[0]!.id });
    }

    const year = new Date().getFullYear();
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    const code = `SAV-${year}-${rand}`;

    const [candidate] = await db.insert(candidatesTable).values({
      candidateCode: code,
      fullName: sub.fullName,
      email: sub.email,
      phone: sub.phone ?? null,
      dateOfBirth: sub.dateOfBirth ?? null,
      gender: null,
      maritalStatus: sub.maritalStatus ?? null,
      permanentAddress: sub.permanentAddress ?? null,
      qualification: sub.degree ?? null,
      collegeName: sub.medicalCollege ?? null,
      status: "pending",
      programId,
    }).returning();

    if (sub.specialization) {
      const specs = await db.select().from(specialitiesTable);
      const spec = specs.find((s) => s.name === sub.specialization);
      if (spec) {
        await db.insert(candidatePreferencesTable).values({
          candidateId: candidate!.id,
          specialityId: spec.id,
          preferenceOrder: 1,
        });
      }
    }

    await db
      .update(applicationSubmissionsTable)
      .set({ status: "approved", reviewedAt: new Date() })
      .where(eq(applicationSubmissionsTable.id, id));

    res.json({ message: "Candidate created", candidateId: candidate!.id });
  }
);

router.get("/apply/:token", async (req, res) => {
  const [form] = await db
    .select()
    .from(applicationFormsTable)
    .where(eq(applicationFormsTable.token, req.params.token));
  if (!form) return res.status(404).json({ error: "Form not found" });
  if (!form.isActive) return res.status(410).json({ error: "This form is no longer accepting submissions" });
  if (form.deadline && new Date() > form.deadline) {
    return res.status(410).json({ error: "The deadline for this form has passed" });
  }

  const [program] = await db.select().from(programsTable).where(eq(programsTable.id, form.programId));
  res.json({ ...form, programName: program?.name ?? null });
});

router.post("/apply/:token", async (req, res) => {
  const [form] = await db
    .select()
    .from(applicationFormsTable)
    .where(eq(applicationFormsTable.token, req.params.token));
  if (!form) return res.status(404).json({ error: "Form not found" });
  if (!form.isActive) return res.status(410).json({ error: "This form is no longer accepting submissions" });
  if (form.deadline && new Date() > form.deadline) {
    return res.status(410).json({ error: "The deadline for this form has passed" });
  }

  const body = req.body as Record<string, unknown>;
  if (!body.fullName || !body.email) {
    return res.status(400).json({ error: "Full name and email are required" });
  }

  const [sub] = await db.insert(applicationSubmissionsTable).values({
    formId: form.id,
    status: "pending",
    specialization: (body.specialization as string) ?? null,
    centerPreference: (body.centerPreference as string) ?? null,
    referralSource: (body.referralSource as string) ?? null,
    referredByName: (body.referredByName as string) ?? null,
    mediaSource: (body.mediaSource as string) ?? null,
    fullName: body.fullName as string,
    permanentAddress: (body.permanentAddress as string) ?? null,
    mailingAddress: (body.mailingAddress as string) ?? null,
    phone: (body.phone as string) ?? null,
    email: body.email as string,
    dateOfBirth: (body.dateOfBirth as string) ?? null,
    maritalStatus: (body.maritalStatus as string) ?? null,
    spouseDetails: (body.spouseDetails as string) ?? null,
    healthDeclaration: (body.healthDeclaration as string) ?? null,
    healthDetails: (body.healthDetails as string) ?? null,
    degree: (body.degree as string) ?? null,
    medicalCollege: (body.medicalCollege as string) ?? null,
    university: (body.university as string) ?? null,
    pgQualifications: (body.pgQualifications as string) ?? null,
    doQualification: (body.doQualification as boolean) ?? null,
    doDetails: (body.doDetails as string) ?? null,
    msMdQualification: (body.msMdQualification as boolean) ?? null,
    msMdDetails: (body.msMdDetails as string) ?? null,
    dnbQualification: (body.dnbQualification as boolean) ?? null,
    dnbDetails: (body.dnbDetails as string) ?? null,
    otherTraining: (body.otherTraining as string) ?? null,
    medicalCouncilNumber: (body.medicalCouncilNumber as string) ?? null,
    diagnosticSkills: body.diagnosticSkills ? JSON.stringify(body.diagnosticSkills) : null,
    surgicalExperience: body.surgicalExperience ? JSON.stringify(body.surgicalExperience) : null,
    totalSurgeries: (body.totalSurgeries as string) ?? null,
    publications: (body.publications as string) ?? null,
    presentations: (body.presentations as string) ?? null,
    lor1Url: (body.lor1Url as string) ?? null,
    lor1RefName: (body.lor1RefName as string) ?? null,
    lor1RefContact: (body.lor1RefContact as string) ?? null,
    lor1RefEmail: (body.lor1RefEmail as string) ?? null,
    lor2Url: (body.lor2Url as string) ?? null,
    lor2RefName: (body.lor2RefName as string) ?? null,
    lor2RefContact: (body.lor2RefContact as string) ?? null,
    lor2RefEmail: (body.lor2RefEmail as string) ?? null,
    otherInformation: (body.otherInformation as string) ?? null,
    declarationAccepted: (body.declarationAccepted as boolean) ?? false,
    paymentUrl: (body.paymentUrl as string) ?? null,
    photoUrl: (body.photoUrl as string) ?? null,
  }).returning();

  res.status(201).json({ success: true, submissionId: sub!.id });
});

export default router;
