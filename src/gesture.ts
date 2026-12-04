/** Pointer movement that reads as a hand in a recording: the pointer glides between places instead of jumping. */
import type { Page } from "@playwright/test";

export interface Spot {
  x: number;
  y: number;
}

export interface Pace {
  /** How long the movement takes, in milliseconds. */
  ms?: number;
}

const STEP_MS = 16;
const where = new WeakMap<Page, Spot>();

/** Slow at both ends, fast in the middle: 0 to 1 for t from 0 to 1. */
export function ease(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

/** The places along a straight glide, ending exactly on `to` (the start itself is left out). */
export function glidePoints(from: Spot, to: Spot, steps: number): Spot[] {
  const count = Math.max(1, Math.round(steps));
  return Array.from({ length: count }, (_, i) => {
    const t = ease((i + 1) / count);
    return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
  });
}

/** How long a glide should take when the scenario does not say: longer for a longer distance, within limits. */
export function defaultMs(from: Spot, to: Spot): number {
  return Math.min(900, Math.max(250, Math.hypot(to.x - from.x, to.y - from.y) * 1.6));
}

/** Tell the glide where the pointer is after something else moved it (a helper that clicks, say). */
export function pointerIsAt(page: Page, at: Spot): void {
  where.set(page, at);
}

/** Move the pointer to a place smoothly from wherever it was last. */
export async function glide(page: Page, to: Spot, pace: Pace = {}): Promise<void> {
  const size = page.viewportSize() ?? { width: 0, height: 0 };
  const from = where.get(page) ?? { x: size.width / 2, y: size.height / 2 };
  const ms = pace.ms ?? defaultMs(from, to);
  for (const at of glidePoints(from, to, ms / STEP_MS)) {
    await page.mouse.move(at.x, at.y);
    await page.waitForTimeout(STEP_MS);
  }
  where.set(page, to);
}

/** Glide to a place and click it. */
export async function click(page: Page, at: Spot, pace: Pace = {}): Promise<void> {
  await glide(page, at, pace);
  await page.waitForTimeout(120);
  await page.mouse.click(at.x, at.y);
}

/** Glide to the middle of an element and click it. */
export async function clickOn(page: Page, selector: string, pace: Pace = {}): Promise<void> {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`Nothing to click at "${selector}"`);
  await click(page, { x: box.x + box.width / 2, y: box.y + box.height / 2 }, pace);
}

export interface DragOptions extends Pace {
  /** Runs with the button still down, after the pointer has arrived: wait here for the page to show the drag. */
  beforeRelease?: () => Promise<void>;
}

/** Press at one place, glide to another and release. */
export async function drag(page: Page, from: Spot, to: Spot, options: DragOptions = {}): Promise<void> {
  await glide(page, from);
  await page.waitForTimeout(150);
  await page.mouse.down();
  await glide(page, to, { ms: options.ms ?? defaultMs(from, to) * 1.5 });
  if (options.beforeRelease) await options.beforeRelease();
  await page.waitForTimeout(250);
  await page.mouse.up();
}
