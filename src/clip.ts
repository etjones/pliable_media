/** What a scenario imports: `test` with a `clip` that takes stills and marks the part of the recording to keep, and
 *  `pliable()`, the shared steps of the Pliable checkout being captured (its own app/uitests/app.ts, so the steps
 *  always match that checkout's page). */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { test as base, type Page } from "@playwright/test";
import { showCursor, withoutCursor } from "./cursor.ts";

export { expect } from "@playwright/test";
export * from "./gesture.ts";

function need(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set: run scenarios through "node src/cli.ts capture"`);
  return value;
}

/** The checkout's shared test steps (openApp, selectFace, startSketch and the rest). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function pliable(): Promise<any> {
  return import(pathToFileURL(join(need("PLIABLE_CHECKOUT"), "app", "uitests", "app.ts")).href);
}

export interface Clip {
  /** Save a picture of the page as <name>.png, without the drawn pointer. */
  still(name: string): Promise<void>;
  /** The recording is kept from here... */
  begin(): Promise<void>;
  /** ...to here. Without these the whole recording is kept. */
  end(): Promise<void>;
  /** Wait, so a viewer can take in what just happened. */
  pause(ms?: number): Promise<void>;
}

/** The file name a scenario's outputs get: its title in lower case with dashes. */
export function slug(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function makeClip(page: Page, out: string, started: number, marks: { start?: number; end?: number }): Clip {
  const now = (): number => (Date.now() - started) / 1000;
  return {
    still: (name) => withoutCursor(page, async () => { await page.screenshot({ path: join(out, `${slug(name)}.png`) }); }),
    begin: async () => { marks.start = now(); },
    end: async () => { marks.end = now(); },
    pause: (ms = 600) => page.waitForTimeout(ms),
  };
}

export const test = base.extend<{ clip: Clip }>({
  clip: async ({ page }, use, testInfo) => {
    const out = need("CAPTURE_OUT");
    mkdirSync(out, { recursive: true });
    const started = Date.now();
    const marks: { start?: number; end?: number } = {};
    await showCursor(page);
    await use(makeClip(page, out, started, marks));
    const length = (Date.now() - started) / 1000;
    const video = page.video();
    await page.close();
    if (!video || testInfo.status !== "passed") return;
    const name = slug(testInfo.title);
    await video.saveAs(join(out, `${name}.webm`));
    writeFileSync(join(out, `${name}.json`), JSON.stringify({ start: marks.start ?? 0, end: marks.end ?? length }) + "\n");
  },
});
