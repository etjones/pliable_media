import assert from "node:assert/strict";
import { test } from "node:test";
import { ffmpegArgs } from "../src/convert.ts";

const shape = { start: 1.5, end: 4, width: 800, fps: 15 };

test("every format is cut to the marked part of the recording", () => {
  for (const format of ["gif", "webp", "mp4"] as const) {
    const args = ffmpegArgs(format, "in.webm", `out.${format}`, shape);
    assert.deepEqual(args.slice(0, 7), ["-y", "-ss", "1.500", "-t", "2.500", "-i", "in.webm"]);
    assert.equal(args.at(-1), `out.${format}`);
    assert.ok(args.join(" ").includes("fps=15,scale=800:-2"));
  }
});

test("a GIF gets its own palette and loops", () => {
  const args = ffmpegArgs("gif", "in.webm", "out.gif", shape);
  assert.ok(args.join(" ").includes("palettegen"));
  assert.deepEqual(args.slice(-3), ["-loop", "0", "out.gif"]);
});

test("an MP4 is encoded so browsers play it", () => {
  const args = ffmpegArgs("mp4", "in.webm", "out.mp4", shape).join(" ");
  assert.ok(args.includes("libx264") && args.includes("yuv420p") && args.includes("+faststart"));
});

test("a clip that ends before it starts is refused", () => {
  assert.throws(() => ffmpegArgs("gif", "in.webm", "out.gif", { ...shape, end: 1 }), /before it starts/);
});
