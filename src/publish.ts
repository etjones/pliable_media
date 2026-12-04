/** Publishing: captured files are copied under media/, committed, and (only when asked) pushed. Files for a pull
 *  request or issue are never overwritten, so an old link keeps showing what it showed. */
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { basename, join } from "node:path";

export const MEDIA = "media";
const PLACE = /^(pr|issues)\/\d+$|^docs(\/[a-z0-9][a-z0-9._-]*)*$/;

/** The folder under media/ for a place like "pr/123", "issues/45" or "docs/push-pull". */
export function placeFolder(place: string): string {
  const tidy = place.replace(/^\/+|\/+$/g, "");
  if (!PLACE.test(tidy)) throw new Error(`"${place}" is not a place media goes: use pr/<number>, issues/<number> or docs[/<name>]`);
  return `${MEDIA}/${tidy}`;
}

/** Whether files in this place may be replaced (documentation pictures are regenerated; the rest are a record). */
export function mayReplace(place: string): boolean {
  return placeFolder(place).startsWith(`${MEDIA}/docs`);
}

/** Where each file goes in the repository, as paths from its root. Fails on two files with one name. */
export function destinations(place: string, files: string[]): { from: string; to: string }[] {
  const folder = placeFolder(place);
  const plan = files.map((from) => ({ from, to: `${folder}/${basename(from)}` }));
  const names = plan.map((p) => p.to);
  const twice = names.find((name, i) => names.indexOf(name) !== i);
  if (twice) throw new Error(`Two files would both be published as ${twice}`);
  return plan;
}

function git(root: string, args: string[]): string {
  const run = spawnSync("git", args, { cwd: root, encoding: "utf8" });
  if (run.status !== 0) throw new Error(`git ${args.join(" ")} failed:\n${run.stderr || run.stdout}`);
  return run.stdout.trim();
}

/** Copy the files into place and commit them; push when `push` is set. Returns the published paths. */
export function publish(root: string, place: string, files: string[], push: boolean): string[] {
  const plan = destinations(place, files);
  for (const { from, to } of plan) {
    if (!existsSync(from)) throw new Error(`No such file: ${from}`);
    if (existsSync(join(root, to)) && !mayReplace(place)) throw new Error(`${to} is already published and is never replaced: publish under another name`);
  }
  mkdirSync(join(root, placeFolder(place)), { recursive: true });
  for (const { from, to } of plan) copyFileSync(from, join(root, to));
  const paths = plan.map((p) => p.to);
  git(root, ["add", "--", ...paths]);
  if (git(root, ["status", "--porcelain", "--", ...paths])) git(root, ["commit", "-m", `Add media for ${place}`, "--", ...paths]);
  if (push) git(root, ["push"]);
  return paths;
}
