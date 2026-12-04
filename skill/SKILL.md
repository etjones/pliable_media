---
name: pliable-media
description: Capture screenshots and short clips (GIF, WebP, MP4) of Pliable features with scripted, repeatable scenarios, and publish them to the media repository so pull requests, issues and documentation can link them. Use whenever asked to record, screenshot, demo, show before/after, or illustrate a Pliable feature, bug or change, or to add a picture or animation to a Pliable PR, issue or doc.
---

# Pliable media

Scripted captures of Pliable's real page, and the repository the results are published in. Do not capture by hand with
browser tools or a one-off script when this skill applies: the results would not be repeatable or match earlier ones.

## Where things are

The tool is the repository this skill lives in. Find it once per session:

```bash
dirname "$(realpath ~/.claude/skills/pliable-media)"
```

Call that `$MEDIA`. Run every command below from `$MEDIA`. Its `README.md` has the full reference.

- `scenarios/<name>.capture.ts`: one scenario per feature. List the folder before writing a new one.
- `src/clip.ts`: what scenarios import (`test`, `clip`, `pliable()`, `glide`, `click`, `clickOn`, `drag`, `pointerIsAt`).
- `out/<label>/`: capture results (not committed).
- `media/`: published files. `media.config.json`: the repository and branch links point at. Never write the
  repository's address anywhere else; get links from the tool.

## Capture

```bash
node src/cli.ts capture <scenario> --pliable <path to a Pliable checkout> --label <name> --formats gif
```

- `--pliable` is the checkout or worktree to capture; the tool starts its own core and page from it (ports 8793 and
  5293, an empty temporary data folder) and stops them. It never touches servers that are already running.
- The checkout needs `npm install` done in `app/` and Playwright's Chromium installed. If the tool says something is
  missing, report it; do not install into a checkout that is not yours to change without asking.
- **Before and after:** run the same scenario twice with different checkouts and labels, for example
  `--pliable <main worktree> --label before` and `--pliable <feature checkout> --label after`. Same size, same steps.
- `--fresh` leaves the first-use notice unread; use it only for a capture of first use itself (the `startup`
  scenario). Without it the notice is read before the scenarios run.
- Captures set `VITE_NO_STARTUP_PROMPTS=1`. A checkout that honors it shows no first-use card or tips; an older one
  still shows them.
- Formats: `gif` plays inline when linked from a PR or issue (the default). `webp` is smaller and also inline. `mp4`
  is sharpest but GitHub only plays it when a person drags it into the comment box; by link it is just a link.
- Keep clips short (under about 10 seconds) so a GIF stays a few megabytes. `--width` (default 800) and `--fps`
  (default 15) trade size for quality.
- Always look at what was captured (Read the PNG; for a clip, make a contact sheet with
  `ffmpeg -i clip.gif -vf "fps=1.5,scale=640:-1,tile=3x3" -frames:v 1 sheet.png` in a scratch folder) before publishing
  or reporting. A passing run is not proof the clip shows the feature.

## Writing a scenario

Copy `scenarios/pushpull.capture.ts`. Rules:

- Import only from `../src/clip.ts`. Get Pliable's shared steps with `const app = await pliable()`; they are the
  captured checkout's own `app/uitests/app.ts` (`openApp`, `selectFace`, `clickableFaces`, `startSketch`,
  `sketchToScreen`, `drawLine`, `modelView` and so on), so read that file in the checkout for what exists.
- Start with `await app.openApp(page)`: a fresh bracket sample.
- `clip.begin()` and `clip.end()` mark the part of the recording that is kept. Do setup before `begin`.
- Move the pointer with `glide`, `click`, `clickOn` and `drag` so it travels like a hand. After a checkout step that
  clicks somewhere itself, call `pointerIsAt(page, spot)` so the next glide starts from the right place.
- In a drag, wait for the page to show the drag before releasing (`beforeRelease`), as the sample does; a fast
  press-move-release can be read as a click.
- `clip.pause()` after each visible change, so a viewer can follow. `clip.still("name")` saves a PNG without the pointer.
- First-use tips can pop up during a clip. To keep them out, press the page's own "Turn all hints off" button during
  setup, after `openApp`.
- The test title becomes the file name ("push pull" gives `push-pull.gif`).
- A scenario reaches state only through the page, as a user would. If a feature cannot be reached that way, say so.

## Publish

```bash
node src/cli.ts publish --to pr/<number> out/after/push-pull.gif out/after/push-pull-after.png
```

- Places: `pr/<number>`, `issues/<number>`, `docs` or `docs/<name>`. Files for a PR or issue are never replaced
  (publish under a new name); documentation pictures are replaced when regenerated.
- The command copies, commits in `$MEDIA` and prints the markdown to paste. Use that markdown as printed.
- **Pushing publishes to a public repository.** Add `--push` only when the user has said to push, in this
  conversation or as a standing instruction. Otherwise publish without it and tell the user the links work after they
  push. The same goes for editing a PR or issue to add the markdown: ask first.
- A capture of unmerged work becomes public once pushed. Say so if the branch is not public yet.
- `node src/cli.ts url media/pr/12/push-pull.gif` prints the markdown for a file published earlier.

## Limits

- The page only: no desktop-app window, no operating-system dialogs.
- The recording is the browser's own video (25 frames a second, modest bitrate). Fine for a GIF; not broadcast quality.
- Scenarios follow Pliable's page. When one breaks after a page change, fix the scenario (or the step in the
  checkout's `app/uitests/app.ts`, which is Pliable's to change, by its own rules).
