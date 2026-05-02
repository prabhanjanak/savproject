import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable, candidatesTable } from "@workspace/db";
import { requireAuth, requireRole } from "../middleware/auth";
import { pgTable, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";

// Inline table since we haven't added it to the shared schema yet
import { sql } from "drizzle-orm";

const router: Router = Router();

async function getPanelStatus() {
  const rows = await db.execute(sql`
    SELECT dps.id, dps.doctor_id, dps.is_engaged, dps.engaged_since, dps.current_candidate_id, dps.updated_at,
           u.full_name as doctor_name, u.email as doctor_email, u.unit_id,
           un.name as unit_name,
           c.full_name as current_candidate_name, c.candidate_code as current_candidate_code
    FROM doctor_panel_status dps
    JOIN users u ON u.id = dps.doctor_id
    LEFT JOIN units un ON un.id = u.unit_id
    LEFT JOIN candidates c ON c.id = dps.current_candidate_id
    ORDER BY u.full_name
  `);
  return rows.rows;
}

// GET /panel/live — CEC sees all doctors + status
router.get("/panel/live", requireAuth, requireRole("central_exam_coordinator", "super_admin", "program_admin"), async (req, res) => {
  const panel = await getPanelStatus();
  // Also ensure rows exist for any doctor that might not have a status row
  const doctors = await db.select().from(usersTable).where(eq(usersTable.role, "doctor"));
  for (const d of doctors) {
    await db.execute(sql`
      INSERT INTO doctor_panel_status (doctor_id) VALUES (${d.id})
      ON CONFLICT (doctor_id) DO NOTHING
    `);
  }
  const fresh = await getPanelStatus();
  res.json(fresh.map((r: Record<string, unknown>) => ({
    doctorId: r["doctor_id"],
    doctorName: r["doctor_name"],
    doctorEmail: r["doctor_email"],
    unitId: r["unit_id"],
    unitName: r["unit_name"],
    isEngaged: r["is_engaged"],
    engagedSince: r["engaged_since"],
    currentCandidateId: r["current_candidate_id"],
    currentCandidateName: r["current_candidate_name"],
    currentCandidateCode: r["current_candidate_code"],
    updatedAt: r["updated_at"],
  })));
});

// PATCH /panel/status — doctor toggles their status
router.patch("/panel/status", requireAuth, requireRole("doctor"), async (req, res) => {
  const doctorId = req.user!.userId;
  const { isEngaged, candidateId } = req.body as { isEngaged: boolean; candidateId?: number | null };

  // Ensure a row exists
  await db.execute(sql`
    INSERT INTO doctor_panel_status (doctor_id) VALUES (${doctorId})
    ON CONFLICT (doctor_id) DO NOTHING
  `);

  if (isEngaged) {
    await db.execute(sql`
      UPDATE doctor_panel_status
      SET is_engaged = true,
          engaged_since = now(),
          current_candidate_id = ${candidateId ?? null},
          updated_at = now()
      WHERE doctor_id = ${doctorId}
    `);
  } else {
    await db.execute(sql`
      UPDATE doctor_panel_status
      SET is_engaged = false,
          engaged_since = null,
          current_candidate_id = null,
          updated_at = now()
      WHERE doctor_id = ${doctorId}
    `);
  }

  const [row] = (await db.execute(sql`
    SELECT dps.*, c.full_name as candidate_name
    FROM doctor_panel_status dps
    LEFT JOIN candidates c ON c.id = dps.current_candidate_id
    WHERE dps.doctor_id = ${doctorId}
  `)).rows;

  res.json({
    doctorId,
    isEngaged: (row as Record<string, unknown>)["is_engaged"],
    currentCandidateId: (row as Record<string, unknown>)["current_candidate_id"],
    currentCandidateName: (row as Record<string, unknown>)["candidate_name"],
  });
});

// GET /panel/my-status — doctor's own status
router.get("/panel/my-status", requireAuth, requireRole("doctor"), async (req, res) => {
  const doctorId = req.user!.userId;
  await db.execute(sql`
    INSERT INTO doctor_panel_status (doctor_id) VALUES (${doctorId})
    ON CONFLICT (doctor_id) DO NOTHING
  `);
  const [row] = (await db.execute(sql`
    SELECT dps.*, c.full_name as candidate_name, c.candidate_code
    FROM doctor_panel_status dps
    LEFT JOIN candidates c ON c.id = dps.current_candidate_id
    WHERE dps.doctor_id = ${doctorId}
  `)).rows;

  res.json({
    isEngaged: (row as Record<string, unknown>)["is_engaged"] ?? false,
    currentCandidateId: (row as Record<string, unknown>)["current_candidate_id"],
    currentCandidateName: (row as Record<string, unknown>)["candidate_name"],
    currentCandidateCode: (row as Record<string, unknown>)["candidate_code"],
  });
});

export default router;
