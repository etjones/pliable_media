/** A drawn pointer for recordings: a browser's video has no mouse pointer in it, so the page draws one that follows
 *  the mouse and shows a ring while the button is down. It takes no clicks and is not in stills (see hideCursor). */
import type { Page } from "@playwright/test";

const ID = "pliable-media-cursor";

/** Runs in the page before its own code. */
function drawCursor(id: string): void {
  const build = (): void => {
    if (document.getElementById(id)) return;
    const cursor = document.createElement("div");
    cursor.id = id;
    cursor.style.cssText =
      "position:fixed;left:0;top:0;width:24px;height:24px;z-index:2147483647;pointer-events:none;display:none;will-change:transform";
    cursor.innerHTML =
      '<div data-ring style="position:absolute;left:-14px;top:-14px;width:28px;height:28px;border-radius:50%;' +
      'background:rgba(255,196,0,.35);border:2px solid rgba(255,170,0,.9);box-sizing:border-box;opacity:0;transition:opacity .12s"></div>' +
      '<svg width="24" height="24" viewBox="0 0 24 24" style="position:absolute;left:-2px;top:-1px;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.45))">' +
      '<path d="M3 2 L3 19 L7.6 14.9 L10.6 21.6 L13.4 20.4 L10.5 13.8 L16.6 13.6 Z" fill="#fff" stroke="#111" stroke-width="1.3" stroke-linejoin="round"/></svg>';
    document.documentElement.appendChild(cursor);
    const ring = cursor.querySelector<HTMLElement>("[data-ring]")!;
    const place = (e: MouseEvent): void => {
      cursor.style.display = "block";
      cursor.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    };
    window.addEventListener("mousemove", place, true);
    window.addEventListener("mousedown", (e) => { place(e); ring.style.opacity = "1"; }, true);
    window.addEventListener("mouseup", () => { ring.style.opacity = "0"; }, true);
  };
  if (document.documentElement) build();
  document.addEventListener("DOMContentLoaded", build);
}

/** Draw the pointer on this page and on every page it loads afterwards. */
export async function showCursor(page: Page): Promise<void> {
  await page.addInitScript(drawCursor, ID);
}

/** Take the drawn pointer off the page while `task` runs (a still, say). */
export async function withoutCursor<T>(page: Page, task: () => Promise<T>): Promise<T> {
  const set = (value: string) => page.evaluate(([id, v]) => document.getElementById(id)?.style.setProperty("visibility", v), [ID, value]);
  await set("hidden");
  try {
    return await task();
  } finally {
    await set("visible");
  }
}
