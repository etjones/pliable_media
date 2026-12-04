import { expect, test } from "@playwright/test";

// Runs once before the captures: reads the first-use notice so no capture has it over the page. A checkout that honors
// VITE_NO_STARTUP_PROMPTS never shows the notice; the page asks the core about it before it loads the model, so once
// the model is in, the notice is up if it is coming at all. The first start of the core can be slow.
test("read the first-use notice", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/");
  await expect(page.locator("#status")).toContainText(/\d+ faces/, { timeout: 45_000 });
  const understand = page.getByRole("button", { name: "I understand" });
  const shown = await understand.isVisible();
  console.log(shown ? "first-use notice: shown, now read" : "first-use notice: not shown");
  if (shown) {
    await understand.click();
    await expect(understand).toBeHidden();
  }
});
