import { expect, test } from "@playwright/test";

// Runs once before the captures: reads the first-use notice so no capture has it over the page. The first start of the
// core can be slow, so the page gets longer than usual to connect.
test("read the first-use notice", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/");
  const understand = page.getByRole("button", { name: "I understand" });
  await understand.click({ timeout: 45_000 });
  await expect(understand).toBeHidden();
  await page.reload();
  await expect(page.locator("#status")).toContainText(/\d+ faces/, { timeout: 45_000 });
});
