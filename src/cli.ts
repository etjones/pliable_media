/** The command line: capture scenarios from a Pliable checkout, publish the results, print a published file's link. */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { checkedCheckout, linkModules, runnerCommand } from "./checkout.ts";
import { CLIP_FORMATS, convert, type ClipFormat } from "./convert.ts";
import { publish } from "./publish.ts";
import { ROOT, loadSettings } from "./settings.ts";
import { markdownFor } from "./urls.ts";

const USAGE = `Usage:
  node src/cli.ts capture [scenario...] --pliable <checkout> [--label <name>] [--formats gif,webp,mp4]
                          [--width 800] [--fps 15] [--size 1280x720] [--core-port 8793] [--page-port 5293] [--fresh]
      Runs scenarios/<scenario>.capture.ts (all of them when none is named) against the checkout and writes
      stills and clips to out/<label>/ (label "latest" when not given). PLIABLE_CHECKOUT can stand in for --pliable.
      --fresh leaves the first-use notice unread, for a capture of first use itself.

  node src/cli.ts publish --to <pr/N | issues/N | docs[/name]> [--push] <file...>
      Copies the files under media/, commits them and prints the markdown that shows them. Pushes only with --push.

  node src/cli.ts url <path under the repository...>
      Prints the markdown for files that are already published.`;

function number(text: string, what: string): number {
  const value = Number(text);
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${what} must be a positive number, not "${text}"`);
  return value;
}

function formats(text: string): ClipFormat[] {
  const asked = text.split(",").map((f) => f.trim()).filter(Boolean);
  const unknown = asked.filter((f) => !CLIP_FORMATS.includes(f as ClipFormat));
  if (unknown.length) throw new Error(`Unknown format ${unknown.join(", ")}: use ${CLIP_FORMATS.join(", ")}`);
  return asked as ClipFormat[];
}

function convertRecordings(out: string, wanted: ClipFormat[], width: number, fps: number): string[] {
  const made: string[] = [];
  for (const file of readdirSync(out).filter((f) => f.endsWith(".webm"))) {
    const name = file.slice(0, -".webm".length);
    const marks = JSON.parse(readFileSync(join(out, `${name}.json`), "utf8")) as { start: number; end: number };
    for (const format of wanted) {
      const output = join(out, `${name}.${format}`);
      convert(format, join(out, file), output, { ...marks, width, fps });
      made.push(output);
    }
  }
  return made;
}

function capture(argv: string[]): void {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      pliable: { type: "string", default: process.env.PLIABLE_CHECKOUT },
      label: { type: "string", default: "latest" },
      formats: { type: "string", default: "gif" },
      width: { type: "string", default: "800" },
      fps: { type: "string", default: "15" },
      size: { type: "string", default: "1280x720" },
      "core-port": { type: "string", default: "8793" },
      "page-port": { type: "string", default: "5293" },
      fresh: { type: "boolean", default: false },
    },
  });
  if (!values.pliable) throw new Error("Say which Pliable checkout to capture: --pliable <path>");
  const size = /^(\d+)x(\d+)$/.exec(values.size);
  if (!size) throw new Error(`--size is <width>x<height>, not "${values.size}"`);
  const wanted = formats(values.formats);
  const checkout = checkedCheckout(values.pliable);
  const out = join(ROOT, "out", values.label);
  mkdirSync(out, { recursive: true });
  linkModules(ROOT, checkout);
  const { command, args, env } = runnerCommand(ROOT, {
    checkout,
    out,
    scenarios: positionals,
    fresh: values.fresh,
    width: Number(size[1]),
    height: Number(size[2]),
    corePort: number(values["core-port"], "--core-port"),
    pagePort: number(values["page-port"], "--page-port"),
  });
  const run = spawnSync(command, args, { cwd: ROOT, env: { ...process.env, ...env }, stdio: "inherit" });
  if (run.status !== 0) throw new Error("The capture run failed; nothing was converted");
  const clips = convertRecordings(out, wanted, number(values.width, "--width"), number(values.fps, "--fps"));
  const stills = readdirSync(out).filter((f) => f.endsWith(".png")).map((f) => join(out, f));
  console.log(["", "Captured:", ...[...stills, ...clips].map((f) => `  ${f}`)].join("\n"));
}

function publishFiles(argv: string[]): void {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { to: { type: "string" }, push: { type: "boolean", default: false } },
  });
  if (!values.to || positionals.length === 0) throw new Error("publish needs --to <place> and at least one file");
  const paths = publish(ROOT, values.to, positionals.map((f) => resolve(f)), values.push);
  printMarkdown(paths);
  if (!values.push) console.log("\nCommitted but not pushed: the links work once this repository is pushed.");
}

function printMarkdown(paths: string[]): void {
  const settings = loadSettings();
  for (const path of paths) {
    const label = path.split("/").pop()!.replace(/\.[^.]+$/, "").replace(/-/g, " ");
    console.log(markdownFor(settings, path, label));
  }
}

function urls(argv: string[]): void {
  if (argv.length === 0) throw new Error("url needs at least one published file");
  const paths = argv.map((f) => relative(ROOT, resolve(f)));
  const outside = paths.find((p) => p.startsWith("..") || !existsSync(join(ROOT, p)));
  if (outside) throw new Error(`${outside} is not a file in this repository`);
  printMarkdown(paths);
}

function main(argv: string[]): void {
  const [command, ...rest] = argv;
  if (command === "capture") capture(rest);
  else if (command === "publish") publishFiles(rest);
  else if (command === "url") urls(rest);
  else console.log(USAGE);
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
