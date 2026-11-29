import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { AppError } from "../../utils/AppError.js";

/**
 * Development-only StorageProvider that keeps files on local disk.
 * Interface (shared by any future driver):
 *   save({ buffer, folder }) -> { key, url }
 *   remove(key)              -> void
 *   getPublicUrl(key)        -> string
 *
 * The file type is decided from the file's own bytes, never from the
 * client-supplied mimetype or filename.
 */

const MAX_BYTES_DEFAULT = 1024 * 1024; // 1 MB, the limit the UI already shows
const KEY_RE = /^[a-z0-9-]+\/[a-f0-9-]{36}\.(jpg|png|webp)$/;

export function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { ext: "png", mime: "image/png" };
  }
  if (buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

export function createLocalStorage({ dir, publicBasePath = "/uploads", maxBytes = MAX_BYTES_DEFAULT }) {
  const root = path.resolve(dir);

  function resolveKey(key) {
    if (typeof key !== "string" || !KEY_RE.test(key)) throw AppError.badRequest("Invalid storage key");
    const full = path.resolve(root, key);
    if (!full.startsWith(root + path.sep)) throw AppError.badRequest("Invalid storage key");
    return full;
  }

  return {
    driver: "local",
    root,
    publicBasePath,

    getPublicUrl(key) {
      resolveKey(key);
      return `${publicBasePath}/${key}`;
    },

    async save({ buffer, folder = "misc" }) {
      if (!/^[a-z0-9-]+$/.test(folder)) throw new Error("LocalStorage: invalid folder name");
      if (!Buffer.isBuffer(buffer) || buffer.length === 0) throw AppError.badRequest("File is empty", [], "EMPTY_FILE");
      if (buffer.length > maxBytes) {
        throw new AppError(413, "FILE_TOO_LARGE", `File exceeds the ${Math.round(maxBytes / 1024)} KB limit`);
      }
      const type = detectImageType(buffer);
      if (!type) {
        throw new AppError(415, "UNSUPPORTED_MEDIA_TYPE", "Only JPEG, PNG and WebP images are allowed");
      }
      const key = `${folder}/${randomUUID()}.${type.ext}`;
      const full = resolveKey(key);
      await mkdir(path.dirname(full), { recursive: true });
      await writeFile(full, buffer, { flag: "wx" });
      return { key, url: `${publicBasePath}/${key}` };
    },

    async remove(key) {
      const full = resolveKey(key);
      try {
        await unlink(full);
      } catch (err) {
        if (err.code !== "ENOENT") throw err;
      }
    },
  };
}
