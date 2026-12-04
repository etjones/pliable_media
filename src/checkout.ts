/** The Pliable checkout a capture runs against. Captures use the checkout's own browser-test runner and installed
 *  browsers, reached through a node_modules link here, so this repository installs nothing of its own. */
import { existsSync, lstatSync, symlinkSync, unlinkSync } from "node:fs";
import { join, resolve } from "node:path";

/** What has to be in a checkout before it can be captured; the list of what is missing (empty when ready). */
export function missingFromCheckout(checkout: string, exists: (path: string) => boolean = existsSync): string[] {
  const needed: [string, string][] = [
    [join("app", "uitests", "app.ts"), "the shared browser-test steps"],
    [join("app", "node_modules", ".bin", "playwright"), "the browser-test runner (run `npm install` in app/, then `npx playwright install chromium`)"],
    [join("core", "pyproject.toml"), "the core"],
  ];
  return needed.filter(([path]) => !exists(join(checkout, path))).map(([path, what]) => `${path}: ${what}`);
}

/** The checkout's full path, checked. */
export function checkedCheckout(path: string): string {
  const checkout = resolve(path);
  const missing = missingFromCheckout(checkout);
  if (missing.length) throw new Error(`${checkout} cannot be captured. Missing:\n  ${missing.join("\n  ")}`);
  return checkout;
}

/** Point this repository's node_modules at the checkout's, replacing a link left by an earlier run. */
export function linkModules(root: string, checkout: string): void {
  const link = join(root, "node_modules");
  const there = lstatSync(link, { throwIfNoEntry: false });
  if (there && !there.isSymbolicLink()) throw new Error(`${link} is a real folder; it must be a link this tool manages. Remove it.`);
  if (there) unlinkSync(link);
  symlinkSync(join(checkout, "app", "node_modules"), link, "dir");
}

export interface CaptureRun {
  checkout: string;
  out: string;
  scenarios: string[];
  width: number;
  height: number;
  corePort: number;
  /** Leave the first-use notice unread, for a capture of first use itself. */
  fresh: boolean;
  pagePort: number;
}

/** The command and environment that run the scenarios. */
export function runnerCommand(root: string, run: CaptureRun): { command: string; args: string[]; env: Record<string, string> } {
  return {
    command: join(run.checkout, "app", "node_modules", ".bin", "playwright"),
    args: ["test", "--config", join(root, "playwright.config.ts"), ...run.scenarios],
    env: {
      PLIABLE_CHECKOUT: run.checkout,
      CAPTURE_OUT: run.out,
      CAPTURE_WIDTH: String(run.width),
      CAPTURE_HEIGHT: String(run.height),
      CAPTURE_CORE_PORT: String(run.corePort),
      CAPTURE_PAGE_PORT: String(run.pagePort),
      // A checkout that knows this keeps its first-use pop-ups out of captures; its shared steps read it too.
      VITE_NO_STARTUP_PROMPTS: "1",
      CAPTURE_FRESH: run.fresh ? "1" : "0",
    },
  };
}
