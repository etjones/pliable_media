import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultMs, ease, glidePoints } from "../src/gesture.ts";

test("easing starts at 0, ends at 1 and never goes backwards", () => {
  assert.equal(ease(0), 0);
  assert.equal(ease(1), 1);
  assert.equal(ease(0.5), 0.5);
  let last = 0;
  for (let t = 0; t <= 1; t += 0.05) {
    assert.ok(ease(t) >= last);
    last = ease(t);
  }
});

test("a glide ends exactly on its target and stays on the line", () => {
  const points = glidePoints({ x: 10, y: 20 }, { x: 110, y: 70 }, 25);
  assert.equal(points.length, 25);
  assert.deepEqual(points.at(-1), { x: 110, y: 70 });
  for (const p of points) assert.ok(Math.abs((p.x - 10) / 2 - (p.y - 20)) < 1e-9);
});

test("a glide moves least at its ends", () => {
  const xs = glidePoints({ x: 0, y: 0 }, { x: 100, y: 0 }, 20).map((p) => p.x);
  const first = xs[0];
  const middle = xs[10] - xs[9];
  const last = xs[19] - xs[18];
  assert.ok(first < middle && last < middle);
});

test("a glide always has at least one step", () => {
  assert.deepEqual(glidePoints({ x: 0, y: 0 }, { x: 5, y: 5 }, 0), [{ x: 5, y: 5 }]);
});

test("the default duration grows with distance within its limits", () => {
  assert.equal(defaultMs({ x: 0, y: 0 }, { x: 1, y: 0 }), 250);
  assert.equal(defaultMs({ x: 0, y: 0 }, { x: 5000, y: 0 }), 900);
  assert.ok(defaultMs({ x: 0, y: 0 }, { x: 300, y: 0 }) > defaultMs({ x: 0, y: 0 }, { x: 200, y: 0 }));
});
