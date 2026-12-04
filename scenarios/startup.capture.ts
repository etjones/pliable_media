import { click, expect, pliable, test } from "../src/clip.ts";
import type { Page } from "@playwright/test";

// First use: what opens by itself when the page starts and a face is first selected. Capture with --fresh, so the
// first-use notice has not been read. It does not use openApp, which closes the pop-ups this is about.
async function closeIfShown(page: Page, name: string): Promise<void> {
  const button = page.getByRole("button", { name }).first();
  if (!(await button.isVisible())) return;
  const box = (await button.boundingBox())!;
  await click(page, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
  await page.waitForTimeout(700);
}

test("startup prompts", async ({ page, clip }) => {
  const app = await pliable();
  await page.goto("/");
  await expect(page.locator("#status")).toContainText(/\d+ faces/, { timeout: 45_000 });
  await clip.begin();
  await clip.pause(2500); // the Getting started card opens a moment after the page
  await clip.still("startup prompts at start");

  await closeIfShown(page, "I understand");
  await closeIfShown(page, "Got it");
  const [face] = await app.clickableFaces(page);
  await click(page, face.at);
  await clip.pause(1500);
  await clip.still("startup prompts with a face selected");
  await closeIfShown(page, "Got it");
  await clip.pause(800);
  await clip.end();
});
