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

  // 解いたことは、開き直しても残る。画面は元のコードに戻り、前に解いたコードを開ける
  await page.reload();
  await box.scrollIntoViewIfNeeded();
  await expect(box.getByText("解答済み")).toBeVisible();
  await expect(editor).toHaveValue(code);
  await box.getByRole("button", { name: "前に解いたコードを開く" }).click();
  await expect(editor).toHaveValue(solved);
});

test("空欄の残る行に印が付き、ほかのファイルの行へも動ける", async ({
  page,
}) => {
  await page.goto("/vue/basics/props-emits");
  const box = lab(page, "検索の言葉を、親へ知らせる");
  await box.scrollIntoViewIfNeeded();
  await expect(box.locator('[data-mark="todo"]')).toHaveCount(2);

  await box.getByRole("button", { name: /^4行目へ移動/ }).click();
  await page.keyboard.type("defineEmits");
  await expect(box.locator('[data-line="4"]')).toHaveAttribute(
    "data-mark",
    "edited",
  );
  const rest = box.getByRole("status").getByRole("button");
  await expect(rest).toHaveCount(2);

  await rest.filter({ hasText: "App.vue" }).click();
  const editor = box.getByRole("textbox", { name: "App.vueのコード" });
  await expect(editor).toBeFocused();
  expect(
    await editor.evaluate((field: HTMLTextAreaElement) =>
      field.value.slice(field.selectionStart, field.selectionEnd),
    ),
  ).toBe("___");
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

test("空欄の問題は、押せなくなるボタンにフォーカスが残り、戻すと前の結果が消える", async ({
  page,
}) => {
  const TITLE = "在庫の数を動かす";
  await page.goto("/vue/basics/reactivity");
  const box = lab(page, TITLE);
  await box.scrollIntoViewIfNeeded();
  const hint = box.getByRole("button", { name: /^ヒント/ });
  await hint.focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press("Enter");
  await expect(hint).toHaveAttribute("aria-disabled", "true");
  await expect(hint).toBeFocused();

  const editor = box.getByRole("textbox", { name: "App.vueのコード" });
  const code = await editor.inputValue();
  await editor.fill(code.replaceAll("___", "x"));
  await box.getByRole("button", { name: "答え合わせ" }).click();
  // どの項目も同じ理由で止まるので、理由は1つだけ出る
  await expect(box.getByText("まだ合っている項目が無い")).toBeVisible();
  await expect(
    box.getByRole("status").getByText(/xが、宣言も読み込みもされていません/),
  ).toHaveCount(2);

  await editor.fill(
    code.replace("___(3)", "ref(3)").replaceAll("stock.___", "stock.value"),
  );
  await expect(result(page, TITLE).getByText("在庫: 3個")).toBeVisible();
  await box.getByRole("button", { name: "はじめに戻す" }).click();
  await expect(box.locator("iframe")).toHaveCount(0);
});

test("Nuxtのルートの図は、ファイルを置いて開け、キーボードで消しても続けて操作できる", async ({
  page,
}) => {
  await page.goto("/vue/nuxt-basics/routing-layouts");
  const box = page
    .locator("section.not-prose")
    .filter({ has: page.getByLabel("開くURL") });
  await box.getByLabel(/^置くファイル/).fill("users/[id].vue");
  const add = box.getByRole("button", { name: "このファイルを置く" });
  await add.press("Enter");
  await expect(add).toBeFocused();
  await box.getByLabel("開くURL", { exact: true }).fill("/users/42");
  await expect(box.getByText('{"id":"42"}')).toBeVisible();

  await box
    .getByRole("button", { name: "users/[id].vueを消す" })
    .press("Enter");
  await expect(box.getByText('{"id":"42"}')).toHaveCount(0);
  await expect(
    box.getByRole("list", { name: "app/pages/の中のファイル" }),
  ).toBeFocused();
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
