import { expect, test, type Locator, type Page } from "@playwright/test";

// ============================================================
// セキュリティの演習の枠と、ブラウザの「戻る」
// 演習の中身は単体テスト（features/security/labs/labs.test.ts）が見る。ここでは、枠の中の移動が
// ブラウザの履歴に入らないことを確かめる。履歴に入るかはブラウザが決めるので、jsdomでは分からない。
// ============================================================

/** 最初の演習の1つ前のページ */
const BEFORE_LABS = "/security/basics/origin-site";
/** 演習のあるページ。前から順に、「NEXT STEP」でつながっている */
const LAB_PAGES = [
  "/security/injection/sql-injection",
  "/security/injection/xss",
  "/security/injection/os-command",
  "/security/access/idor",
  "/security/access/path-traversal",
  "/security/access/csrf",
  "/security/access/ssrf",
  "/security/auth/session",
  "/security/auth/jwt",
];
const XSS_PAGE = "/security/injection/xss";

const labs = (page: Page) => page.locator('section[aria-label^="演習: "]');
const historyLength = (page: Page) => page.evaluate(() => history.length);

/** 演習の枠に、いま見えているページ */
const screen = (lab: Locator) =>
  lab.locator("iframe:not([aria-hidden])").contentFrame().locator("body");

/** すべての演習に、模擬サーバーの応答が出るまで待つ */
async function ready(page: Page) {
  await expect(labs(page).first()).toBeVisible();
  for (const lab of await labs(page).all()) {
    await expect(screen(lab)).toContainText("ツバメ文具店");
  }
}

/** 前のページから、リンクで移る */
async function openByLink(page: Page, path: string) {
  await page.getByRole("link", { name: /NEXT STEP/ }).click();
  await expect(page).toHaveURL(new RegExp(`${path}$`));
  await ready(page);
}

const goBack = (page: Page) => page.evaluate(() => history.back());

test("どの演習のページも、開いて履歴が増えるのは1つだけで、「戻る」1回で前のページに戻る", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto(BEFORE_LABS);
  for (const path of LAB_PAGES) {
    const before = await historyLength(page);
    await openByLink(page, path);
    expect(await historyLength(page), path).toBe(before + 1);
  }
  for (const path of LAB_PAGES.slice(0, -1).reverse()) {
    await goBack(page);
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await ready(page);
  }
  await goBack(page);
  await expect(page).toHaveURL(new RegExp(`${BEFORE_LABS}$`));
});

test("演習を操作しても、テーマを変えても、「戻る」1回で前のページに戻る", async ({
  page,
}) => {
  await page.goto(LAB_PAGES[0]);
  await openByLink(page, XSS_PAGE);
  const opened = await historyLength(page);
  const lab = labs(page).first();
  const press = (name: string) =>
    lab.getByRole("button", { name, exact: true }).click();

  await test.step("フォームを送信する", async () => {
    await press("正規のレビュー");
    await press("投稿する");
    await expect(screen(lab)).toContainText("値段も満足");
    expect(await historyLength(page)).toBe(opened);
  });

  await test.step("ページの中のリンクで移る", async () => {
    await press("ツバメ文具店");
    await expect(screen(lab)).toContainText("のページへ");
    expect(await historyLength(page)).toBe(opened);
  });

  await test.step("アドレスバーで移る", async () => {
    const address = lab.getByLabel("アドレスバー");
    await address.fill("https://shop.example/products/1");
    await address.press("Control+Enter");
    await expect(screen(lab)).toContainText("値段も満足");
    expect(await historyLength(page)).toBe(opened);
  });

  await test.step("被害者のブラウザに切り替え、行動させる", async () => {
    await press("被害者のブラウザ");
    await expect(screen(lab)).not.toContainText("値段も満足");
    await press("被害者にこの行動をさせる");
    await expect(screen(lab)).toContainText("値段も満足");
    expect(await historyLength(page)).toBe(opened);
  });

  await test.step("テーマを切り替える", async () => {
    const background = () =>
      screen(lab).evaluate((body) => getComputedStyle(body).backgroundColor);
    const light = await background();
    await page.getByTitle("ダークモード").click();
    await expect.poll(background).not.toBe(light);
    expect(await historyLength(page)).toBe(opened);
  });

  await goBack(page);
  await expect(page).toHaveURL(new RegExp(`${LAB_PAGES[0]}$`));
});

test("枠を選んでいる間に中身が替わっても、フォーカスは枠に残り、ページの位置も動かない", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto(XSS_PAGE);
  const lab = labs(page).first();
  await expect(screen(lab)).toContainText("ツバメ文具店");
  await screen(lab).click();
  const frame = lab.locator("iframe:not([aria-hidden])");
  await expect(frame).toBeFocused();
  const position = await page.evaluate(() => window.scrollY);

  // 端末の設定に合わせてテーマが変わると、枠の中身も作り直される
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(screen(lab)).toHaveCSS("background-color", "rgb(35, 36, 41)");
  await expect(lab.locator("iframe")).toHaveCount(1);
  await expect(frame).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(position);
});
