import { test, expect } from "@playwright/test";

// ============================================================
// サイトのデータを遮断したブラウザーでも起動できること
// 遮断した設定では、window.localStorage・window.sessionStorageを読むだけでSecurityErrorになる。
// 以前は学習記録のフックなどが読み込み時に投げ、どのページも真っ白になっていた。
// ============================================================

test.describe("ストレージを遮断したブラウザー", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      for (const name of ["localStorage", "sessionStorage"]) {
        Object.defineProperty(window, name, {
          configurable: true,
          get() {
            throw new DOMException("Access is denied for this document.", "SecurityError");
          },
        });
      }
    });
  });

  for (const path of ["/", "/react", "/threejs/ocean/color"]) {
    test(`${path} が表示され、ページのエラーが出ない`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible({ timeout: 10_000 });
      expect(errors).toEqual([]);
    });
  }

  test("ステップの完了は、タブを開いている間だけ覚える", async ({ page }) => {
    await page.goto("/react/react-basics/hello-react");
    const button = page.getByRole("button", { name: "このステップを完了にする" });
    await expect(button).toBeVisible({ timeout: 10_000 });
    await button.click();
    await expect(page.getByRole("button", { name: "ステップ完了済" })).toBeVisible({ timeout: 10_000 });
  });
});
