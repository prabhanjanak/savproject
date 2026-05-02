import app from "./app";
import { logger } from "./lib/logger";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function runStartupFixes() {
  // Correct the super admin email if the old placeholder is still present
  const [old] = await db.select().from(usersTable).where(eq(usersTable.email, "admin@sankaraeye.com"));
  if (old) {
    await db.update(usersTable).set({ email: "saravanan@sankaraeye.com" }).where(eq(usersTable.id, old.id));
    logger.info("Corrected super admin email from admin@ to saravanan@sankaraeye.com");
  }
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");

  runStartupFixes().catch((e) => logger.error({ err: e }, "Startup fixes failed"));
});
