import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSettings } from "../src/settings.ts";
import { markdownFor, rawUrl, repositoryName } from "../src/urls.ts";

const settings = { repository: "https://github.com/someone/pliable_media", branch: "main" };

test("the settings come from the file, and the environment overrides them", () => {
  const text = JSON.stringify(settings);
  assert.deepEqual(parseSettings(text, {}), settings);
  assert.deepEqual(parseSettings(text, { PLIABLE_MEDIA_REPOSITORY: "https://github.com/org/media", PLIABLE_MEDIA_BRANCH: "next" }), {
    repository: "https://github.com/org/media",
    branch: "next",
  });
});

test("settings without a repository or branch are refused", () => {
  assert.throws(() => parseSettings("{}", {}), /repository/);
  assert.throws(() => parseSettings('{"repository":"https://github.com/a/b"}', {}), /branch/);
});

test("the owner and name are read from every form of a repository address", () => {
  const expected = { owner: "someone", name: "pliable_media" };
  for (const address of [
    "https://github.com/someone/pliable_media",
    "https://github.com/someone/pliable_media/",
    "https://github.com/someone/pliable_media.git",
    "git@github.com:someone/pliable_media.git",
  ]) assert.deepEqual(repositoryName(address), expected, address);
  assert.throws(() => repositoryName("https://example.com/x/y"), /Not a GitHub/);
});

test("a link follows the repository in the settings", () => {
  assert.equal(rawUrl(settings, "media/pr/12/push-pull.gif"), "https://raw.githubusercontent.com/someone/pliable_media/main/media/pr/12/push-pull.gif");
  const moved = { repository: "git@github.com:org/media.git", branch: "main" };
  assert.equal(rawUrl(moved, "media/pr/12/push-pull.gif"), "https://raw.githubusercontent.com/org/media/main/media/pr/12/push-pull.gif");
});

test("a link can name a commit, and odd characters in a path are escaped", () => {
  assert.equal(rawUrl(settings, "media/docs/a b#1.png", "abc123"), "https://raw.githubusercontent.com/someone/pliable_media/abc123/media/docs/a%20b%231.png");
});

test("pictures are shown inline and videos are linked", () => {
  assert.match(markdownFor(settings, "media/pr/1/a.gif", "a"), /^!\[a\]\(https:.*a\.gif\)$/);
  assert.match(markdownFor(settings, "media/pr/1/a.mp4", "a"), /^\[a\]\(https:.*a\.mp4\)$/);
});
