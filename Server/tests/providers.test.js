import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtemp, rm, readFile, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import request from "supertest";
import { createEmailProvider } from "../src/providers/email/index.js";
import { createStorageProvider } from "../src/providers/storage/index.js";
import { createLocalStorage, detectImageType } from "../src/providers/storage/local.driver.js";
import { makeApp, quietLogger } from "./helpers.js";

const png = (extra = 32) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(extra, 1)]);
const jpeg = (extra = 32) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(extra, 2)]);
const webp = (extra = 32) => Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBP"), Buffer.alloc(extra, 3)]);

describe("email provider (console driver)", () => {
  it("prints the message, records it, and says it was NOT really delivered", async () => {
    const lines = [];
    const email = createEmailProvider({ driver: "console", nodeEnv: "development", logger: { log: (l) => lines.push(l) } });
    const result = await email.send({ to: "a@b.co", subject: "Your code", text: "123456" });
    expect(result).toEqual({ driver: "console", delivered: "console" });
    expect(lines[0]).toContain("to=a@b.co");
    expect(lines[0]).toContain("123456");
    expect(email.outbox).toHaveLength(1);
  });

  it("rejects a bad recipient, empty subject or empty body", async () => {
    const email = createEmailProvider({ driver: "console", nodeEnv: "test", logger: quietLogger });
    await expect(email.send({ to: "nope", subject: "s", text: "t" })).rejects.toThrow(/recipient/);
    await expect(email.send({ to: "a@b.co", subject: " ", text: "t" })).rejects.toThrow(/subject/);
    await expect(email.send({ to: "a@b.co", subject: "s", text: "" })).rejects.toThrow(/text/);
  });

  it("refuses to run in production and rejects unknown drivers", () => {
    expect(() => createEmailProvider({ driver: "console", nodeEnv: "production" })).toThrow(/production/);
    expect(() => createEmailProvider({ driver: "brevo", nodeEnv: "development" })).toThrow(/Unsupported/);
  });
});

describe("detectImageType()", () => {
  it("identifies JPEG, PNG and WebP by their bytes", () => {
    expect(detectImageType(jpeg()).mime).toBe("image/jpeg");
    expect(detectImageType(png()).mime).toBe("image/png");
    expect(detectImageType(webp()).mime).toBe("image/webp");
  });

  it("rejects text, HTML, SVG, GIF and tiny buffers", () => {
    for (const b of ["hello world, not an image", "<html><script>alert(1)</script></html>", '<svg xmlns="http://www.w3.org/2000/svg"/>', "GIF89a....padding.."]) {
      expect(detectImageType(Buffer.from(b))).toBeNull();
    }
    expect(detectImageType(Buffer.from([0xff, 0xd8, 0xff]))).toBeNull();
    expect(detectImageType("string")).toBeNull();
  });
});

describe("storage provider (local driver)", () => {
  let dir;
  let storage;
  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), "tripcraft-uploads-"));
    storage = createLocalStorage({ dir });
  });
  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("saves an image under a random key with the extension from its real type", async () => {
    const { key, url } = await storage.save({ buffer: png(), folder: "avatars" });
    expect(key).toMatch(/^avatars\/[0-9a-f-]{36}\.png$/);
    expect(url).toBe(`/uploads/${key}`);
    expect((await readFile(path.join(dir, key))).equals(png())).toBe(true);
  });

  it("uses a different key every time", async () => {
    const a = await storage.save({ buffer: jpeg(), folder: "avatars" });
    const b = await storage.save({ buffer: jpeg(), folder: "avatars" });
    expect(a.key).not.toBe(b.key);
  });

  it("rejects non-images regardless of what the client claimed", async () => {
    await expect(storage.save({ buffer: Buffer.from("<script>alert(1)</script> padding padding") })).rejects.toMatchObject({
      status: 415,
      code: "UNSUPPORTED_MEDIA_TYPE",
    });
  });

  it("rejects empty and oversize files", async () => {
    await expect(storage.save({ buffer: Buffer.alloc(0) })).rejects.toMatchObject({ status: 400, code: "EMPTY_FILE" });
    await expect(storage.save({ buffer: png(1024 * 1024) })).rejects.toMatchObject({ status: 413, code: "FILE_TOO_LARGE" });
    // exactly at the limit is fine
    await expect(storage.save({ buffer: png(1024 * 1024 - 8) })).resolves.toHaveProperty("key");
  });

  it("rejects unsafe folder names", async () => {
    for (const folder of ["../etc", "a/b", "", "A B"]) {
      await expect(storage.save({ buffer: png(), folder })).rejects.toThrow(/folder/);
    }
  });

  it("removes a file, and removing a missing file is not an error", async () => {
    const { key } = await storage.save({ buffer: webp(), folder: "avatars" });
    await storage.remove(key);
    await expect(stat(path.join(dir, key))).rejects.toThrow();
    await expect(storage.remove(key)).resolves.toBeUndefined();
  });

  it("refuses path traversal and malformed keys in remove() and getPublicUrl()", async () => {
    for (const key of ["../../etc/passwd", "avatars/../../x.png", "/etc/passwd", "avatars/x.png", "avatars/" + "a".repeat(36) + ".exe", 42, null]) {
      await expect(storage.remove(key)).rejects.toMatchObject({ status: 400 });
      expect(() => storage.getPublicUrl(key)).toThrow();
    }
  });

  it("is created by the factory, and refuses to run in production", () => {
    expect(createStorageProvider({ driver: "local", uploadDir: dir, nodeEnv: "development" }).driver).toBe("local");
    expect(() => createStorageProvider({ driver: "local", uploadDir: dir, nodeEnv: "production" })).toThrow(/production/);
    expect(() => createStorageProvider({ driver: "s3", uploadDir: dir, nodeEnv: "development" })).toThrow(/Unsupported/);
  });

  it("is served by the app under /uploads with nosniff, and unknown files 404 in the envelope", async () => {
    const { url } = await storage.save({ buffer: png(), folder: "avatars" });
    const app = makeApp({ storage });
    const ok = await request(app).get(url);
    expect(ok.status).toBe(200);
    expect(ok.headers["x-content-type-options"]).toBe("nosniff");
    expect(ok.headers["content-type"]).toBe("image/png");
    const missing = await request(app).get("/uploads/avatars/00000000-0000-0000-0000-000000000000.png");
    expect(missing.status).toBe(404);
    expect(missing.body.success).toBe(false);
  });
});
