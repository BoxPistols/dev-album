import { test, expect, type Page } from "@playwright/test";

// ============================================================
// API設計マニュアルの送信画面
// 単体テストは部品だけを描くので、実際のページに置いたときのはみ出しと、
// キーボードだけの操作、外部へ通信していないことは、実ブラウザで確かめる。
// ============================================================

const LAB_PAGES = [
  "/api/basics/http",
  "/api/basics/rest",
  "/api/basics/resources",
  "/api/rest-design/http-methods",
  "/api/rest-design/status-codes",
  "/api/rest-design/request-response",
  "/api/rest-design/idempotency",
  "/api/rest-design/caching",
  "/api/rest-design/pagination",
  "/api/rest-design/error-handling",
  "/api/build/auth",
  "/api/build/rate-limiting",
  "/api/build/validation",
  "/api/build/versioning",
  "/api/build/webhooks",
  "/api/openapi/document-structure",
  "/api/openapi/schema-components",
  "/api/openapi/swagger-ui",
  "/api/practice/react",
  "/api/quality/debugging-tools",
];

const firstLab = (page: Page) =>
  page
    .locator("section.not-prose")
    .filter({ hasText: "このページで試す" })
    .first();

test("狭い画面で、どのページの部品も横にはみ出さず、2画面以内に始まる", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 360, height: 800 });
  for (const path of LAB_PAGES) {
    await page.goto(path);
    const lab = firstLab(page);
    await expect(lab, path).toBeVisible();
    const size = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(size.scroll, `${path}が横にはみ出す`).toBeLessThanOrEqual(
      size.client,
    );
    const box = await lab.boundingBox();
    expect(box?.y ?? Infinity, `${path}の部品が遠い`).toBeLessThan(800 * 2);
  }
});

test("キーボードだけで、例を選んで送り、前との違いまで見る", async ({
  page,
}) => {
  const errors: string[] = [];
  const outside: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (request.url().includes("api.example.com")) outside.push(request.url());
  });
  await page.goto("/api/rest-design/idempotency");

  await page.getByRole("button", { name: "キー無しで注文" }).focus();
  await page.keyboard.press("Enter");
  const path = page.getByLabel("パス", { exact: true });
  await path.focus();
  await page.keyboard.press("Control+Enter");
  await page.keyboard.press("Control+Enter");
  // 送ったあとも、選んでいた欄に残る
  await expect(path).toBeFocused();
  await expect(page.getByText(/#2 POST/)).toBeVisible();

  await page.getByRole("tab", { name: "レスポンス" }).focus();
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "前との違い" })).toBeFocused();
  await expect(page.getByText(/リクエスト: 同じ/)).toBeVisible();
  expect(errors).toEqual([]);
  expect(outside).toEqual([]);
});

test("送信を繰り返しても、部品の高さがほとんど変わらない", async ({ page }) => {
  await page.goto("/api/basics/http");
  const lab = firstLab(page);
  await expect(lab).toBeVisible();
  const height = async () => (await lab.boundingBox())?.height ?? 0;
  const before = await height();
  for (const example of ["ユーザーを作成", "いないユーザー"]) {
    await page.getByRole("button", { name: example }).click();
    await page.getByRole("button", { name: "送信", exact: true }).click();
    expect(Math.abs((await height()) - before)).toBeLessThan(60);
  }
});

test("めくり終えてから1ページ目を送り直すと、新しい並びが見える所に出る", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/api/rest-design/pagination");
  const lab = firstLab(page);
  const press = (name: string) =>
    lab.getByRole("button", { name, exact: true }).click();
  const rows = lab
    .getByRole("region", { name: /画面に並んだ人/ })
    .getByRole("row");

  await press("送信");
  await press("先頭の人が退会する");
  await press("オフセット: 2ページ目");
  await press("送信");
  // 届かなかった人は、並びの途中の、本当なら出ていた場所に入る
  await expect(rows.nth(5)).toContainText("届いていない（抜け）");
  await press("カーソル: 1ページ目");
  await press("送信");
  await expect(rows).toHaveCount(5);
  await expect(rows.nth(1)).toContainText("111");
});

test("仕様書の欄は、打ち間違いや深すぎる入れ子でも止まらず、直すと戻る", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/api/openapi/document-structure");
  const lab = firstLab(page);
  const editor = lab.getByLabel("openapi.yaml");
  const original = await editor.inputValue();

  await editor.fill(`a: ${"[".repeat(5000)}`);
  await expect(lab.getByText(/入れ子が深すぎます/)).toBeVisible();
  await editor.fill(original.replace("  title", " title"));
  await expect(lab.getByText(/字下げ/).first()).toBeVisible();
  await editor.fill(original);
  await expect(lab.getByText("指摘が3件")).toBeVisible();
  expect(errors).toEqual([]);
});
