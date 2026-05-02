import { Router } from "express";
import * as fs from "fs";
import * as path from "path";
import * as XLSX from "xlsx";
import { db, specialitiesTable, unitsTable, programsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireRole } from "../middleware/auth";

const router: Router = Router();

const SEAT_MATRIX_FILE = "Seat_Matrix_June_2026_1777703776666.xlsx";

const SPEC_ALIAS: Record<string, string> = {
  "cornea": "Cornea",
  "glaucoma": "Glaucoma",
  "iol#": "IOL Fellowship",
  "iol": "IOL Fellowship",
  "medical retina*": "Medical Retina",
  "medical retina": "Medical Retina",
  "oculoplasty": "Oculoplasty",
  "pediatric": "Pediatric Ophthalmology",
  "pediatric ophthalmology": "Pediatric Ophthalmology",
  "phaco refractive": "Phaco Refractive",
  "vitreo retina": "Vitreo Retina",
};

function parseMatrix(): { units: string[]; rows: { speciality: string; seats: Record<string, number>; total: number }[] } | null {
  const xlsxPath = path.resolve(process.cwd(), "../../attached_assets", SEAT_MATRIX_FILE);
  if (!fs.existsSync(xlsxPath)) return null;

  const wb = XLSX.readFile(xlsxPath);
  const ws = wb.Sheets[wb.SheetNames[0]!];
  const allRows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1 }) as unknown[][];

  const headerRow = allRows.find((r) => Array.isArray(r) && r[1] === "Unit/Speciality") as unknown[] | undefined;
  if (!headerRow) return null;

  const units: string[] = [];
  let totalColIdx = -1;
  for (let i = 2; i < headerRow.length; i++) {
    const v = String(headerRow[i] ?? "").trim();
    if (v.toLowerCase() === "total") { totalColIdx = i; break; }
    if (v) units.push(v);
  }

  const dataRows = allRows.filter((r) => {
    if (!Array.isArray(r)) return false;
    const spec = String(r[1] ?? "").trim().toLowerCase();
    return spec && spec !== "unit/speciality";
  });

  const rows = dataRows.map((r) => {
    const rawSpec = String(r[1] ?? "").trim();
    const specName = SPEC_ALIAS[rawSpec.toLowerCase()] ?? rawSpec;
    const seats: Record<string, number> = {};
    for (let i = 0; i < units.length; i++) {
      const v = r[i + 2];
      seats[units[i]!] = typeof v === "number" ? v : 0;
    }
    const total = totalColIdx >= 0 && typeof r[totalColIdx] === "number" ? (r[totalColIdx] as number) : Object.values(seats).reduce((a, b) => a + b, 0);
    return { speciality: specName, seats, total };
  });

  return { units, rows };
}

// GET /seat-matrix — return parsed matrix
router.get("/seat-matrix", requireAuth, requireRole("super_admin", "program_admin", "central_exam_coordinator"), async (_req, res) => {
  const matrix = parseMatrix();
  if (!matrix) {
    res.status(404).json({ error: "Seat matrix file not found on server" });
    return;
  }
  res.json(matrix);
});

// POST /seat-matrix/import — write totals into specialities table
router.post("/seat-matrix/import", requireAuth, requireRole("super_admin", "program_admin", "central_exam_coordinator"), async (_req, res) => {
  const matrix = parseMatrix();
  if (!matrix) {
    res.status(404).json({ error: "Seat matrix file not found" });
    return;
  }

  const [program] = await db.select().from(programsTable).limit(1);
  if (!program) { res.status(500).json({ error: "No program found in DB" }); return; }

  const existing = await db.select().from(specialitiesTable);
  const specMap = new Map(existing.map((s) => [s.name.toLowerCase(), s]));

  let updated = 0;
  let inserted = 0;

  for (const row of matrix.rows) {
    const key = row.speciality.toLowerCase();
    const existingSpec = specMap.get(key);
    if (existingSpec) {
      await db.update(specialitiesTable).set({ seats: row.total }).where(eq(specialitiesTable.id, existingSpec.id));
      updated++;
    } else {
      const code = row.speciality.replace(/[^A-Z]/gi, "").toUpperCase().slice(0, 4);
      await db.insert(specialitiesTable).values({
        programId: program.id,
        name: row.speciality,
        code,
        seats: row.total,
      });
      inserted++;
    }
  }

  res.json({ success: true, updated, inserted, total: matrix.rows.length });
});

export default router;
