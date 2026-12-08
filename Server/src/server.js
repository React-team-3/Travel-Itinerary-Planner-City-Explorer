import "dotenv/config";
import { loadEnv, EnvError } from "./config/env.js";
import { assertUtcProcess } from "./utils/time.js";
import { createApp } from "./app.js";
import { createEmailProvider } from "./providers/email/index.js";
import { createStorageProvider } from "./providers/storage/index.js";

async function main() {
  assertUtcProcess();
  const env = loadEnv(process.env);

  if (!env.JWT_SECRET) throw new Error("Set JWT_SECRET (at least 32 characters) in Server/.env");

  // Imported after env validation so a missing DATABASE_URL is reported by
  // loadEnv (with all other problems) rather than by prisma.js.
  const { default: prisma } = await import("./config/prisma.js");

  const emailProvider = createEmailProvider({ driver: env.EMAIL_DRIVER, nodeEnv: env.NODE_ENV });
  const storage = createStorageProvider({
    driver: env.STORAGE_DRIVER,
    uploadDir: env.UPLOAD_DIR,
    nodeEnv: env.NODE_ENV,
  });

  const app = createApp({ env, prisma, emailProvider, storage });
  const server = app.listen(env.PORT, () => {
    console.log(`Server is running on port ${env.PORT}`);
  });

  server.on("error", async err => {
    console.error(err.code === "EADDRINUSE" ? `Port ${env.PORT} is already in use. Stop the old TripCraft server.` : err.message);
    await prisma.$disconnect().catch(() => {});
    process.exit(1);
  });

  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} received, shutting down...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((err) => {
  if (err instanceof EnvError || err.code === "NOT_UTC") console.error(err.message);
  else console.error("Failed to start the server:", err);
  process.exit(1);
});
