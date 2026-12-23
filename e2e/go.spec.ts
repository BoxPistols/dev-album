import { test, expect, type Page } from "@playwright/test";

// ============================================================
// 更新チェッカー（Go入門の講座で作るもの）
// 単体テストはwasmのファイルを直接読むので、配信する場所の誤りや、
// 画面とGoのつなぎ方の不具合を見つけられない。ここでは実ブラウザで確かめる。
// ============================================================

const APP = "/apps/koshin/index.html";

const app = (page: Page, path: string) =>
  path === APP
    ? page.locator("body")
    : page.frameLocator('iframe[title*="更新チェッカー"]').locator("body");

for (const path of ["/go", APP]) {
  test(`${path}: 新しい記事を見つけて、既読にする`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(path);
    const body = app(page, path);

    await expect(body.getByText("準備ができました")).toBeVisible();
    await body.getByRole("button", { name: "いま確かめる" }).click();
    // キーボードで続けて押せるように、選んでいた場所を残す
    await expect(
      body.getByRole("button", { name: "いま確かめる" }),
    ).toBeFocused();
    await expect(
      body.getByRole("heading", { name: /^新しい記事\s1件$/ }),
    ).toBeVisible();
    await body.getByRole("button", { name: "角のパン屋が記事を出す" }).click();
    await body.getByRole("button", { name: "いま確かめる" }).click();
    await expect(
      body.getByRole("heading", { name: /^新しい記事\s2件$/ }),
    ).toBeVisible();
    await body.getByRole("button", { name: "すべて既読にする" }).click();
    await expect(
      body.getByRole("heading", { name: /^新しい記事\s0件$/ }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("画面: サイトを外して、ページのURLで足し直す", async ({ page }) => {
  page.on("dialog", (dialog) => void dialog.accept());
  await page.goto(APP);
  await expect(page.getByText("準備ができました")).toBeVisible();
  await page.getByRole("button", { name: "駅前カフェを外す" }).click();
  await expect(
    page.getByRole("button", { name: "駅前カフェを外す" }),
  ).toHaveCount(0);
  await page.getByLabel("サイトのURL").fill("http://localhost:9000/cafe");
  await page.getByRole("button", { name: "足す", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "駅前カフェを外す" }),
  ).toBeVisible();
});

test("フィードを貼る図: Goのコードを読み込んで、記事を並べる", async ({
  page,
}) => {
  await page.goto("/go/types/interfaces");
  const read = page.getByRole("button", { name: "parseFeedで読む" });
  await read.click();
  await expect(page.getByText("駅前カフェ: 2件")).toBeVisible();

  await page
    .getByLabel("フィードの中身")
    .fill("<rss><channel><title>自分のサイト</title></channel></rss>");
  await read.click();
  await expect(page.getByText("自分のサイト: 0件")).toBeVisible();

  await page.getByRole("button", { name: "ふつうのページ" }).click();
  await read.click();
  await expect(
    page.getByText("記事の一覧（フィード）ではありません").first(),
  ).toBeVisible();
});

test("途中のページから、練習用のサイトの動かし方へ行ける", async ({ page }) => {
  await page.goto("/go/practice/notify");
  await page
    .getByRole("link", { name: "STEP 9の練習用のサイト", exact: true })
    .click();
  await expect(page).toHaveURL(/\/go\/concurrency\/fetch#practice$/);
  await expect(
    page.getByRole("heading", { name: "練習用のサイトを動かす" }),
  ).toBeInViewport();
});
