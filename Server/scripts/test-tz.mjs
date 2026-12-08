// Runs the time-related tests once per process timezone, cross-platform.
// Usage: npm run test:tz
import { spawnSync } from "node:child_process";

const ZONES = ["UTC", "Africa/Cairo", "America/Los_Angeles", "Asia/Kolkata", "Pacific/Kiritimati"];
const files = ["tests/time.test.js", "tests/serializers.test.js"];
const npx = process.platform === "win32" ? "npx.cmd" : "npx";

let failed = false;
for (const tz of ZONES) {
  console.log(`\n=== TZ=${tz} ===`);
  const result = spawnSync(npx, ["vitest", "run", ...files], {
    stdio: "inherit",
    env: { ...process.env, TZ: tz },
    shell: process.platform === "win32",
  });
  if (result.status !== 0) failed = true;
}
process.exit(failed ? 1 : 0);
