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

  test("プレビューの枠の中でも、教材のデモがlocalStorageを使える", async ({ page }) => {
    await page.goto("/");
    // プレビューのHTMLは開発サーバーから関数を読んで作る（枠は親とは別のwindowなので、親の差し替えは届かない）
    const text = await page.evaluate(async () => {
      const { buildPreviewHtml } = await import("/src/lib/preview.ts");
      const code = "function App() { localStorage.setItem('n', '1'); return <p id=\"r\">保存: {localStorage.getItem('n')}</p>; }";
      const frame = document.createElement("iframe");
      frame.setAttribute("sandbox", "allow-scripts allow-same-origin");
      frame.srcdoc = buildPreviewHtml(code);
      document.body.appendChild(frame);
      for (let i = 0; i < 50; i++) {
        await new Promise((resolve) => setTimeout(resolve, 100));
        const result = frame.contentDocument?.getElementById("r");
        if (result) return result.textContent;
      }
      return frame.contentDocument?.body.textContent ?? "";
    });
    expect(text).toBe("保存: 1");
  });

  test("ステップの完了は、タブを開いている間だけ覚える", async ({ page }) => {
    await page.goto("/react/react-basics/hello-react");
    const button = page.getByRole("button", { name: "このステップを完了にする" });
    await expect(button).toBeVisible({ timeout: 10_000 });
    await button.click();
    await expect(page.getByRole("button", { name: "ステップ完了済" })).toBeVisible({ timeout: 10_000 });
  });
});

test.describe("読めるが書き込めないブラウザー（容量切れなど）", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
      };
    });
  });

  test("ページが表示され、ステップの完了もタブを開いている間は効く", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/react/react-basics/hello-react");
    await expect(page.locator("h1").first()).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: "このステップを完了にする" }).click();
    await expect(page.getByRole("button", { name: "ステップ完了済" })).toBeVisible({ timeout: 10_000 });
    expect(errors).toEqual([]);
  });
});
