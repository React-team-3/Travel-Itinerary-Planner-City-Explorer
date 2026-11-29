import { createLocalStorage } from "./local.driver.js";

/**
 * Only a development driver exists. No image service (Cloudinary, Supabase,
 * ...) has been approved by the team yet; a real driver is added here, and
 * allowed in config/env.js, once one is.
 */
export function createStorageProvider({ driver, uploadDir, nodeEnv }) {
  switch (driver) {
    case "local":
      if (nodeEnv === "production") {
        throw new Error("The local-disk storage driver is development-only and refuses to run in production");
      }
      return createLocalStorage({ dir: uploadDir });
    default:
      throw new Error(`Unsupported STORAGE_DRIVER: ${driver}`);
  }
}
