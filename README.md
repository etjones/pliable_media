# pliable_media

Screenshots and short clips of [Pliable](https://github.com/DesignWeaver3D/Pliable) features, and the tool that makes
them. The media is for pull requests, issues and documentation; the tool makes captures repeatable, so a "before" and
an "after" are the same size, the same steps and the same view.

Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## How it works

A scenario is a short script that drives Pliable's real page the way a user would. The tool:

1. takes the path of a Pliable checkout (any branch or worktree),
2. starts that checkout's core and page on its own ports with an empty, temporary data folder,
3. runs the scenario in a headless browser with a drawn pointer that glides instead of jumping,
4. writes stills (PNG) and a recording, and converts the recording to GIF, WebP or MP4 with ffmpeg.

It uses the checkout's own browser-test runner and its shared test steps (`app/uitests/app.ts`), so a scenario's steps
always match the page being captured. This repository installs no packages; `node_modules` here is a link the tool
manages.

## Requirements

- Node 24 or later, `uv`, and `ffmpeg` on the PATH.
- A Pliable checkout with `npm install` done in `app/` and `npx playwright install chromium` run once.
- Optional: [`just`](https://github.com/casey/just) for the short commands below.

## Use

```bash
just run                                   # the sample scenario, from ../Pliable
just capture pushpull --label after        # one scenario, into out/after/
just capture --formats gif,mp4             # every scenario, two formats
just publish --to pr/123 out/after/push-pull.gif
just test
```

Without `just`, or to name the checkout:

```bash
node src/cli.ts capture pushpull --pliable /path/to/Pliable --label after --formats gif,webp
```

Capture options: `--label` (folder under `out/`, default `latest`), `--formats` (`gif`, `webp`, `mp4`; default `gif`),
`--width` (default 800), `--fps` (default 15), `--size` (the page, default `1280x720`), `--core-port` (8793) and
`--page-port` (5293). `PLIABLE_CHECKOUT` can stand in for `--pliable`. `--fresh` leaves the first-use notice unread, for a
capture of first use itself (`scenarios/startup.capture.ts`).

### Before and after

Run one scenario against two checkouts:

```bash
node src/cli.ts capture pushpull --pliable ../Pliable-main --label before
node src/cli.ts capture pushpull --pliable ../Pliable      --label after
```

### Which format

| Format | Linked from a PR or issue | Notes |
| --- | --- | --- |
| PNG | shown inline | stills |
| GIF | plays inline | largest; keep clips under about 10 seconds |
| WebP | plays inline | smaller than GIF |
| MP4 | a plain link | smallest and sharpest; plays inline only when dragged into the comment box by hand |

## Publishing

```bash
node src/cli.ts publish --to pr/123 out/after/push-pull.gif out/after/push-pull-after.png
```

This copies the files to `media/pr/123/`, commits them and prints markdown to paste. It pushes only with `--push`; the
links work once the commit is pushed. Places are `pr/<number>`, `issues/<number>` and `docs` or `docs/<name>`. Files for
a pull request or issue are never replaced, so old links keep showing what they showed; documentation pictures are
replaced when regenerated.

### Where links point

Links are built from [media.config.json](media.config.json):

```json
{ "repository": "https://github.com/etjones/pliable_media", "branch": "main" }
```

If the repository moves, change it there (or set `PLIABLE_MEDIA_REPOSITORY` and `PLIABLE_MEDIA_BRANCH` for one run).
Nothing else names it. Links already pasted into pull requests keep their old address.

## Writing a scenario

Add `scenarios/<name>.capture.ts`; `scenarios/pushpull.capture.ts` is the pattern.

```ts
import { drag, expect, glide, pliable, pointerIsAt, test } from "../src/clip.ts";

test("push pull", async ({ page, clip }) => {
  const app = await pliable();      // the checkout's own shared steps
  await app.openApp(page);          // a fresh bracket sample
  await clip.still("push pull before");
  await clip.begin();               // the clip is kept from here...
  // ...glide, click, drag...
  await clip.end();                 // ...to here
});
```

- `clip.still(name)` saves a PNG without the pointer; `clip.pause(ms)` gives the viewer time.
- `glide`, `click`, `clickOn` and `drag` move the pointer like a hand. After a checkout step that clicks somewhere
  itself, `pointerIsAt(page, spot)` tells the next glide where the pointer is.
- The test's title becomes the file name.

## Layout

| Path | What |
| --- | --- |
| `scenarios/` | one capture script per feature |
| `src/clip.ts` | what scenarios import |
| `src/gesture.ts`, `src/cursor.ts` | gliding pointer movement; the drawn pointer |
| `src/convert.ts` | ffmpeg conversion |
| `src/checkout.ts`, `src/publish.ts`, `src/urls.ts`, `src/settings.ts` | the checkout, publishing, links, settings |
| `src/cli.ts` | the command line |
| `skill/` | instructions for an AI coding assistant; link it into the assistant's skills folder |
| `media/` | published files |
| `out/` | capture results (not committed) |

## Limits

- The page only: no desktop-app window or operating-system dialogs.
- The recording is the browser's own video (25 frames a second), which is enough for a GIF.
- No continuous check runs the scenarios; one that breaks after a page change is found the next time it is captured.
