import { test, expect, type Page } from "@playwright/test";

// ============================================================
// Vueの枠（.vueを書き換えると、結果が変わる）
// 見本と問題の中身は、単体テスト（features/vue/samples/samples.test.ts）が全件を動かす。
// ここでは、実ブラウザでしか分からないこと（CSP・/vendor/の読み込み・枠の入れ替え・フォーカス）を確かめる。
// ============================================================

const lab = (page: Page, title: string) =>
  page
    .locator("section.not-prose")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) });

const result = (page: Page, title: string) =>
  page.frameLocator(`iframe[title="結果: ${title}"]`);

test("書き換えると結果が変わり、間違えると行番号が出て、直すと戻る", async ({
  page,
}) => {
  const TITLE = "refとreactiveを、つなげて、切ってみる";
  await page.goto("/vue/basics/reactivity");
  const box = lab(page, TITLE);
  await box.scrollIntoViewIfNeeded();
  const screen = result(page, TITLE);
  await screen.getByRole("button", { name: "1つ増やす" }).click();
  await expect(screen.getByText("カウント: 1")).toBeVisible();

  const editor = box.getByRole("textbox", { name: "App.vueのコード" });
  const code = await editor.inputValue();
  await editor.fill(code.replace("カウント:", "合計:"));
  await expect(screen.getByText("合計: 0")).toBeVisible();

  // 書きかけのあいだは、直前に動いた結果を残す
  await editor.fill(code.replace("</p>", "</pp>"));
  await expect(box.getByText(/App\.vueの\d+行目/).first()).toBeVisible();
  await expect(screen.getByText("合計: 0")).toBeVisible();

  await editor.fill(code);
  await expect(screen.getByText("カウント: 0")).toBeVisible();
  await expect(box.getByText("いまのコードが動いています")).toBeVisible();
});

test("空欄を埋めると、動かした結果で答え合わせをする", async ({ page }) => {
  const TITLE = "在庫の数を動かす";
  await page.goto("/vue/basics/reactivity");
  const box = lab(page, TITLE);
  await box.scrollIntoViewIfNeeded();
  const editor = box.getByRole("textbox", { name: "App.vueのコード" });
  const code = await editor.inputValue();
  const solved = code
    .replace("___(3)", "ref(3)")
    .replaceAll("stock.___", "stock.value");

  await editor.fill(solved.replace("stock.value--", "stock.value -= 2"));
  await expect(result(page, TITLE).getByText("在庫: 3個")).toBeVisible();
  await box.getByRole("button", { name: "答え合わせ" }).click();
  await expect(box.getByText(/3項目のうち1項目が合っている/)).toBeVisible();

  await editor.fill(solved);
  await expect(result(page, TITLE).getByText("在庫: 3個")).toBeVisible();
  await box.getByRole("button", { name: "答え合わせ" }).click();
  await expect(box.getByText(/^正解。/)).toBeVisible();
});

test("ルーターは枠の中だけで動き、キーボードで編集欄から結果へ移れる", async ({
  page,
}) => {
  const TITLE = "URLで、出す部品を切り替える";
  await page.goto("/vue/state-routing/router");
  const box = lab(page, TITLE);
  await box.scrollIntoViewIfNeeded();
  await result(page, TITLE).getByRole("link", { name: "佐藤さん" }).click();
  await expect(box.getByText("/users/sato", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/vue\/state-routing\/router$/);
  await box.getByRole("button", { name: "前のページへ戻る" }).click();
  await expect(
    result(page, TITLE).getByText("上のリンクを押します"),
  ).toBeVisible();

  await box.getByRole("textbox", { name: "App.vueのコード" }).focus();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Tab");
  await expect(box.getByRole("tab", { name: "画面" })).toBeFocused();
});

test("枠の中から外部へ通信できない", async ({ page }) => {
  const TITLE = "refとreactiveを、つなげて、切ってみる";
  // requestのイベントは、CSPが止めた要求でも起きる。routeには、実際に送り出す要求だけが届く
  const outside: string[] = [];
  await page.route("https://example.com/**", (route) => {
    outside.push(route.request().url());
    return route.abort();
  });
  await page.goto("/vue/basics/reactivity");
  const box = lab(page, TITLE);
  await box.scrollIntoViewIfNeeded();
  await expect(result(page, TITLE).getByText("カウント: 0")).toBeVisible();
  const editor = box.getByRole("textbox", { name: "App.vueのコード" });
  const code = await editor.inputValue();
  await editor.fill(
    code
      .replace(
        "function increment() {",
        "const net = ref('待機')\nfetch('https://example.com/').then(() => { net.value = '届いた' }, () => { net.value = '遮断' })\nfunction increment() {",
      )
      .replace(
        "<p>カウント:",
        '<img src="https://example.com/a.png" alt="" /><p>通信: {{ net }}</p><p>カウント:',
      ),
  );
  await expect(result(page, TITLE).getByText("通信: 遮断")).toBeVisible();
  expect(outside).toEqual([]);
});
