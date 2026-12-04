/** Captures drive the real page of a Pliable checkout against a real core, started here on their own ports with an
 *  empty, temporary data folder. Run through `node src/cli.ts capture`, which sets the environment this reads. */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

function need(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set: run captures through "node src/cli.ts capture"`);
  return value;
}

const CHECKOUT = need("PLIABLE_CHECKOUT");
const CORE_PORT = Number(need("CAPTURE_CORE_PORT"));
const PAGE_PORT = Number(need("CAPTURE_PAGE_PORT"));
const SIZE = { width: Number(need("CAPTURE_WIDTH")), height: Number(need("CAPTURE_HEIGHT")) };
const ADDRESS = "127.0.0.1";
const browser = { ...devices["Desktop Chrome"], viewport: SIZE };

export default defineConfig({
  testDir: "./scenarios",
  outputDir: "./test-results",
  timeout: 90_000,
  workers: 1,
  reporter: "list",
  use: { baseURL: `http://${ADDRESS}:${PAGE_PORT}` },
  projects: [
    { name: "first run", testMatch: /firstrun\.setup\.ts/, use: browser },
    {
      name: "capture",
      testMatch: /\.capture\.ts/,
      // CAPTURE_FRESH leaves the first-use notice unread, for a capture of first use itself.
      dependencies: process.env.CAPTURE_FRESH === "1" ? [] : ["first run"],
      use: { ...browser, video: { mode: "on", size: SIZE } },
    },
  ],
  webServer: [
    {
      command: `uv run pliable-server --host ${ADDRESS} --port ${CORE_PORT}`,
      cwd: join(CHECKOUT, "core"),
      port: CORE_PORT,
      env: { PLIABLE_DATA: mkdtempSync(join(tmpdir(), "pliable-media-")) },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `npx vite --host ${ADDRESS} --port ${PAGE_PORT} --strictPort`,
      cwd: join(CHECKOUT, "app"),
      port: PAGE_PORT,
      env: { VITE_CORE_PORT: String(CORE_PORT), VITE_NO_STARTUP_PROMPTS: need("VITE_NO_STARTUP_PROMPTS") },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
