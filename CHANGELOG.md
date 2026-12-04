# Changelog

Newest first.

## Unreleased

- Captures set `VITE_NO_STARTUP_PROMPTS=1`, so a checkout that honors it shows no first-use notice, card or tips; older checkouts still work.
- Added `--fresh` and the `startup` scenario, for capturing first use with the notice unread.
- Fixed a second capture run failing to replace the `node_modules` link.

## 0.1.0 (2026-12-04)

- Added the capture tool: scripted scenarios run against any Pliable checkout and produce stills and GIF, WebP or MP4 clips.
- Added a drawn pointer and gliding pointer movement for recordings.
- Added publishing under `media/`, with links built from `media.config.json`.
- Added the sample `pushpull` scenario and the assistant skill in `skill/`.
