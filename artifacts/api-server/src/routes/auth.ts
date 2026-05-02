import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { signToken, hashPassword, comparePassword } from "../lib/auth";
import { requireAuth } from "../middleware/auth";

const router: Router = Router();

router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body as { email: string; password: string };
  if (!email || !password) {
    res.status(400).json({ error: "Email and password required" });
    return;
  }
  const lowered = email.toLowerCase().trim();
  if (!lowered.endsWith("@sankaraeye.com")) {
    res.status(403).json({ error: "Only @sankaraeye.com accounts are allowed" });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, lowered));
  if (!user) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }
  if (!user.active) {
    res.status(403).json({ error: "Account is disabled" });
    return;
  }
  const ok = await comparePassword(password, user.passwordHash);
  if (!ok) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }
  const token = signToken({ userId: user.id, email: user.email, role: user.role });
  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      unitId: user.unitId,
      programId: user.programId,
    },
  });
});

router.post("/auth/register-student", async (req, res) => {
  const { email, password, fullName } = req.body as { email: string; password: string; fullName: string };
  if (!email || !password || !fullName) {
    res.status(400).json({ error: "All fields required" });
    return;
  }
  const lowered = email.toLowerCase().trim();
  if (!lowered.endsWith("@sankaraeye.com")) {
    res.status(403).json({ error: "Only @sankaraeye.com accounts are allowed" });
    return;
  }
  const existing = await db.select().from(usersTable).where(eq(usersTable.email, lowered));
  if (existing.length > 0) {
    res.status(409).json({ error: "Email already exists" });
    return;
  }
  const passwordHash = await hashPassword(password);
  const [user] = await db.insert(usersTable).values({
    email: lowered,
    passwordHash,
    fullName,
    role: "student",
  }).returning();
  if (!user) {
    res.status(500).json({ error: "Failed to create account" });
    return;
  }
  const token = signToken({ userId: user.id, email: user.email, role: user.role });
  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      unitId: user.unitId,
      programId: user.programId,
    },
  });
});

router.get("/auth/me", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json({
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    unitId: user.unitId,
    programId: user.programId,
  });
});

export default router;
