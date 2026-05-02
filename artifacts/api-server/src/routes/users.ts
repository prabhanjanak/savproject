import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable, unitsTable, programsTable } from "@workspace/db";
import { hashPassword } from "../lib/auth";
import { requireAuth, requireRole } from "../middleware/auth";

const router: Router = Router();

const COORDINATOR_MANAGEABLE_ROLES = ["central_exam_coordinator", "unit_coordinator", "doctor"];

router.get(
  "/users",
  requireAuth,
  requireRole("super_admin", "program_admin", "central_exam_coordinator"),
  async (req, res) => {
    const role = (req.query["role"] as string | undefined) ?? undefined;
    const callerRole = req.user!.role;
    let all = await db.select().from(usersTable);

    if (callerRole === "central_exam_coordinator") {
      all = all.filter((u) => COORDINATOR_MANAGEABLE_ROLES.includes(u.role));
    }

    const filtered = role ? all.filter((u) => u.role === role) : all;
    const units = await db.select().from(unitsTable);
    const progs = await db.select().from(programsTable);

    const out = filtered.map((u) => {
      const unit = u.unitId ? units.find((x) => x.id === u.unitId) : null;
      const prog = u.programId ? progs.find((x) => x.id === u.programId) : null;
      return {
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        role: u.role,
        unitId: u.unitId,
        unitName: unit?.name ?? null,
        programId: u.programId,
        programName: prog?.name ?? null,
        active: u.active,
        createdAt: u.createdAt.toISOString(),
      };
    });
    res.json(out);
  }
);

router.patch(
  "/users/:userId",
  requireAuth,
  requireRole("super_admin", "central_exam_coordinator"),
  async (req, res) => {
    const id = Number(req.params["userId"]);
    const callerRole = req.user!.role;

    if (callerRole === "central_exam_coordinator") {
      const [target] = await db.select().from(usersTable).where(eq(usersTable.id, id));
      if (!target || !COORDINATOR_MANAGEABLE_ROLES.includes(target.role)) {
        res.status(403).json({ error: "You can only manage coordinators and doctors" });
        return;
      }
    }

    const { active, role, unitId } = req.body as { active?: boolean; role?: string; unitId?: number | null };

    if (callerRole === "central_exam_coordinator" && role && !COORDINATOR_MANAGEABLE_ROLES.includes(role)) {
      res.status(403).json({ error: "You cannot assign this role" });
      return;
    }

    const update: Record<string, unknown> = {};
    if (active !== undefined) update["active"] = active;
    if (role !== undefined) update["role"] = role;
    if (unitId !== undefined) update["unitId"] = unitId;

    const [u] = await db.update(usersTable).set(update).where(eq(usersTable.id, id)).returning();
    if (!u) { res.status(404).json({ error: "Not found" }); return; }

    const units = await db.select().from(unitsTable);
    const unit = u.unitId ? units.find((x) => x.id === u.unitId) : null;
    res.json({ id: u.id, email: u.email, fullName: u.fullName, role: u.role, unitId: u.unitId, unitName: unit?.name ?? null, active: u.active });
  }
);

router.post(
  "/users",
  requireAuth,
  requireRole("super_admin", "central_exam_coordinator"),
  async (req, res) => {
    const callerRole = req.user!.role;
    const { email, fullName, password, role, unitId, programId } = req.body as {
      email: string; fullName: string; password: string; role: string;
      unitId?: number | null; programId?: number | null;
    };

    if (!email || !fullName || !password || !role) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }

    if (callerRole === "central_exam_coordinator" && !COORDINATOR_MANAGEABLE_ROLES.includes(role)) {
      res.status(403).json({ error: "You can only create coordinators and doctors" });
      return;
    }

    const lowered = email.toLowerCase();
    const existing = await db.select().from(usersTable).where(eq(usersTable.email, lowered));
    if (existing.length > 0) {
      res.status(409).json({ error: "Email already exists" });
      return;
    }

    const passwordHash = await hashPassword(password);
    const [user] = await db.insert(usersTable).values({
      email: lowered, fullName, passwordHash, role,
      unitId: unitId ?? null,
      programId: programId ?? null,
    }).returning();

    if (!user) { res.status(500).json({ error: "Failed to create user" }); return; }

    const units = await db.select().from(unitsTable);
    const unit = user.unitId ? units.find((x) => x.id === user.unitId) : null;

    res.status(201).json({
      id: user.id, email: user.email, fullName: user.fullName,
      role: user.role, unitId: user.unitId, unitName: unit?.name ?? null,
      programId: user.programId, programName: null,
      active: user.active, createdAt: user.createdAt.toISOString(),
    });
  }
);

export default router;
