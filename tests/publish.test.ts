import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { linkModules, missingFromCheckout, runnerCommand } from "../src/checkout.ts";
import { destinations, mayReplace, placeFolder, publish } from "../src/publish.ts";

test("media goes under pr, issues or docs and nowhere else", () => {
  assert.equal(placeFolder("pr/123"), "media/pr/123");
  assert.equal(placeFolder("/issues/7/"), "media/issues/7");
  assert.equal(placeFolder("docs"), "media/docs");
  assert.equal(placeFolder("docs/push-pull"), "media/docs/push-pull");
  for (const bad of ["pr", "pr/abc", "../etc", "docs/../..", "elsewhere/1", "pr/1/extra"]) assert.throws(() => placeFolder(bad), /not a place/, bad);
});

test("only documentation pictures may be replaced", () => {
  assert.equal(mayReplace("docs/push-pull"), true);
  assert.equal(mayReplace("pr/1"), false);
  assert.equal(mayReplace("issues/1"), false);
});

test("files keep their names, and two with one name are refused", () => {
  assert.deepEqual(destinations("pr/5", ["/a/before.png", "/b/after.gif"]), [
    { from: "/a/before.png", to: "media/pr/5/before.png" },
    { from: "/b/after.gif", to: "media/pr/5/after.gif" },
  ]);
  assert.throws(() => destinations("pr/5", ["/a/x.png", "/b/x.png"]), /both be published/);
});

function scratchRepository(): string {
  const root = mkdtempSync(join(tmpdir(), "pliable-media-test-"));
  for (const args of [["init", "-q", "-b", "main"], ["config", "user.email", "test@example.com"], ["config", "user.name", "Test"], ["config", "commit.gpgsign", "false"]]) {
    assert.equal(spawnSync("git", args, { cwd: root }).status, 0);
  }
  return root;
}

test("publishing copies and commits, and never replaces a pull request's file", () => {
  const root = scratchRepository();
  const file = join(mkdtempSync(join(tmpdir(), "pliable-media-file-")), "clip.gif");
  writeFileSync(file, "one");
  assert.deepEqual(publish(root, "pr/9", [file], false), ["media/pr/9/clip.gif"]);
  assert.equal(readFileSync(join(root, "media/pr/9/clip.gif"), "utf8"), "one");
  const log = spawnSync("git", ["log", "--format=%s"], { cwd: root, encoding: "utf8" }).stdout.trim();
  assert.equal(log, "Add media for pr/9");
  writeFileSync(file, "two");
  assert.throws(() => publish(root, "pr/9", [file], false), /never replaced/);
  assert.equal(readFileSync(join(root, "media/pr/9/clip.gif"), "utf8"), "one");
});

test("publishing a documentation picture again replaces it", () => {
  const root = scratchRepository();
  const file = join(mkdtempSync(join(tmpdir(), "pliable-media-file-")), "tool.png");
  writeFileSync(file, "one");
  publish(root, "docs", [file], false);
  writeFileSync(file, "two");
  publish(root, "docs", [file], false);
  assert.equal(readFileSync(join(root, "media/docs/tool.png"), "utf8"), "two");
});

test("a checkout reports what it lacks", () => {
  assert.deepEqual(missingFromCheckout("/c", () => true), []);
  const missing = missingFromCheckout("/c", (path) => !path.includes("node_modules"));
  assert.equal(missing.length, 1);
  assert.match(missing[0], /npm install/);
});

test("the run uses the checkout's own runner and this repository's config", () => {
  const run = { checkout: "/c", out: "/o", scenarios: ["pushpull"], width: 1280, height: 720, corePort: 8793, pagePort: 5293, fresh: false };
  const { command, args, env } = runnerCommand("/m", run);
  assert.equal(command, "/c/app/node_modules/.bin/playwright");
  assert.deepEqual(args, ["test", "--config", "/m/playwright.config.ts", "pushpull"]);
  assert.equal(env.PLIABLE_CHECKOUT, "/c");
  assert.equal(env.CAPTURE_PAGE_PORT, "5293");
  assert.equal(env.VITE_NO_STARTUP_PROMPTS, "1");
  assert.equal(env.CAPTURE_FRESH, "0");
  assert.equal(runnerCommand("/m", { ...run, fresh: true }).env.CAPTURE_FRESH, "1");
});

test("the modules link follows the checkout, replacing the one from an earlier run", () => {
  const root = mkdtempSync(join(tmpdir(), "pliable-media-root-"));
  const checkouts = ["a", "b"].map((name) => {
    const checkout = mkdtempSync(join(tmpdir(), `pliable-media-${name}-`));
    mkdirSync(join(checkout, "app", "node_modules"), { recursive: true });
    return checkout;
  });
  for (const checkout of checkouts) {
    linkModules(root, checkout);
    assert.equal(readlinkSync(join(root, "node_modules")), join(checkout, "app", "node_modules"));
  }
});

test("a real node_modules folder is never removed", () => {
  const root = mkdtempSync(join(tmpdir(), "pliable-media-root-"));
  mkdirSync(join(root, "node_modules"));
  assert.throws(() => linkModules(root, "/c"), /real folder/);
});
