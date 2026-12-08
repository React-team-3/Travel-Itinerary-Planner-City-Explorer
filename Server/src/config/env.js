import { z } from "zod";
import { DEFAULT_GEMINI_MODEL } from "../providers/gemini.js";

/**
 * Validated environment. Fails fast with a readable message instead of
 * letting a missing variable surface later as a confusing runtime error.
 * Secrets for later phases (JWT, OTP pepper, ...) are added to this schema in
 * the phase that uses them, not before.
 */

const intFromString = (def, min, max) =>
  z.coerce.number().int().min(min).max(max).default(def);

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  JWT_SECRET: z.string().min(32).optional(),
  GEOAPIFY_API_KEY: z.string().trim().optional(),
  GEOAPIFY_DAILY_BUDGET: intFromString(1500, 1, 100000),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().trim().default(DEFAULT_GEMINI_MODEL),
  PORT: intFromString(5000, 1, 65535),
  DATABASE_URL: z
    .string({ error: "is required (set it in Server/.env)" })
    .refine((v) => /^postgres(ql)?:\/\//.test(v), {
      message: "must be a postgres:// or postgresql:// connection string",
    }),
  // Comma-separated list of browser origins allowed by CORS.
  CORS_ORIGINS: z
    .string()
    .default("http://localhost:5173")
    .transform((v) =>
      v
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    )
    .superRefine((list, ctx) => {
      for (const origin of list) {
        try {
          if (new URL(origin).origin !== origin) throw new Error();
        } catch {
          ctx.addIssue({
            code: "custom",
            message: `"${origin}" is not a bare origin like http://localhost:5173 (no path, no trailing slash)`,
          });
        }
      }
    }),
  // Number of reverse proxies in front of the app (0 = none). Never "true":
  // trusting every X-Forwarded-For hop lets clients fake their IP.
  TRUST_PROXY_HOPS: intFromString(0, 0, 10),
  GLOBAL_RATE_LIMIT_MAX: intFromString(600, 1, 100000),
  EMAIL_DRIVER: z.enum(["console"]).default("console"),
  STORAGE_DRIVER: z.enum(["local"]).default("local"),
  UPLOAD_DIR: z.string().min(1).default(".uploads"),
});

export class EnvError extends Error {
  constructor(issues) {
    super(
      "Invalid environment configuration:\n" +
        issues.map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`).join("\n")
    );
    this.name = "EnvError";
    this.issues = issues;
  }
}

/**
 * @param {Record<string, string | undefined>} source usually process.env
 * @param {{ requireDatabase?: boolean }} [options]
 */
export function loadEnv(source = process.env, { requireDatabase = true } = {}) {
  // Treat empty strings (e.g. "PORT=" in a .env file) as unset.
  const cleaned = Object.fromEntries(
    Object.entries(source).filter(([, v]) => v !== undefined && v !== "")
  );
  const effective = requireDatabase
    ? schema
    : schema.extend({ DATABASE_URL: schema.shape.DATABASE_URL.optional() });

  const result = effective.safeParse(cleaned);
  if (!result.success) throw new EnvError(result.error.issues);

  const env = result.data;
  if (env.NODE_ENV === "production") {
    // The only drivers that exist today are development-only. A real email and
    // image service has to be approved and added before production use.
    const problems = [];
    if (env.EMAIL_DRIVER === "console") {
      problems.push({ path: ["EMAIL_DRIVER"], message: "the console driver is development-only and cannot run in production" });
    }
    if (env.STORAGE_DRIVER === "local") {
      problems.push({ path: ["STORAGE_DRIVER"], message: "the local-disk driver is development-only and cannot run in production" });
    }
    if (problems.length) throw new EnvError(problems);
  }
  return Object.freeze(env);
}
