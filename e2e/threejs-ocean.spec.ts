import { expect, test, type Page } from "@playwright/test";

const demoFrame = (page: Page) => page.frameLocator('iframe[title^="プレビュー"]').first();

// 後半のデモは、シェーダーの書き間違いや、値と一時停止の受け渡しの失敗が、型検査と単体テストでは分からない。
// voyageは部品をすべて使うので、このページを実際に描けば部品の全体を確かめられる
for (const slug of ["sky", "voyage"]) {
  test(`海のデモ（${slug}）: エラーなく描け、止める・値の変更・全画面が効く`, async ({ page }) => {
    test.setTimeout(90_000);   // GPUの無い環境では、最初の1枚に時間がかかる
    const problems: string[] = [];
    page.on("console", (message) => {
      if (/THREE\.WebGLProgram|INVALID_/.test(message.text())) problems.push(message.text());
    });
    await page.goto(`/threejs/ocean/${slug}`);
    const demo = demoFrame(page);
    await expect(demo.locator("canvas")).toBeVisible({ timeout: 30_000 });

    await page.getByRole("button", { name: "止める", exact: true }).click();
    await expect(page.getByRole("button", { name: "動かす", exact: true })).toBeVisible();
    await page.getByRole("slider").first().press("ArrowRight");

    await page.getByRole("button", { name: "全画面", exact: true }).click();
    await expect.poll(() => page.evaluate(() => document.fullscreenElement?.tagName)).toBe("IFRAME");
    await expect(demo.locator("canvas")).toBeFocused();   // そのまま矢印キーで見回せる
    await page.evaluate(() => document.exitFullscreen());

    await expect(demo.locator("#error")).toBeEmpty();
    expect(problems).toEqual([]);
  });
}

test("前半のデモ: クリックするまでは、3Dの上でホイールを回してもページが動く", async ({ page }) => {
  await page.goto("/threejs/ocean/gerstner");
  const canvas = demoFrame(page).locator("canvas");
  await expect(canvas).toBeVisible({ timeout: 15_000 });
  await canvas.hover();
  const before = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before);

  await canvas.click();
  const clicked = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 100);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(clicked);
});
