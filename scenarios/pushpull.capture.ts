import { drag, expect, glide, pliable, pointerIsAt, test } from "../src/clip.ts";

// Select a face of the bracket sample and pull it out along its arrow.
test("push pull", async ({ page, clip }) => {
  const app = await pliable();
  await app.openApp(page);
  await clip.still("push pull before");

  await clip.begin();
  const [first] = await app.clickableFaces(page);
  await glide(page, first.at);
  const face = await app.selectFace(page);
  pointerIsAt(page, face.at);
  await clip.pause(400);

  const length = Math.hypot(face.normal.x, face.normal.y);
  const pulled = { x: face.at.x + (face.normal.x / length) * 90, y: face.at.y + (face.normal.y / length) * 90 };
  await drag(page, face.at, pulled, { beforeRelease: () => expect(page.locator("#dim")).toBeVisible() });
  await expect.poll(async () => (await app.modelView(page)).canUndo).toBe(true);
  await clip.pause(900);
  await clip.end();

  await clip.still("push pull after");
});
