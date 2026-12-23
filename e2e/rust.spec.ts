import { writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, expect, type Page } from "@playwright/test";

// ============================================================
// 明細アプリ（Rust入門の講座で作るもの）
// 単体テストはwasmのファイルを直接読むので、配信する場所の誤りや、
// ブラウザでのファイルの読み込みの不具合を見つけられない。ここでは実ブラウザで確かめる。
// ============================================================

/** 1か月分の明細。Shift_JISで保存した「日付,店名,金額」の見出しと、ASCIIの行 */
function monthlyCsv(month: string) {
  const header = [
    0x93, 0xfa, 0x95, 0x74, 0x2c, 0x93, 0x58, 0x96, 0xbc, 0x2c, 0x8b, 0xe0,
    0x8a, 0x7a, 0x0a,
  ];
  return {
    name: `${month}.csv`,
    mimeType: "text/csv",
    buffer: Buffer.concat([
      Buffer.from(header),
      Buffer.from(`2026/${month}/05,VIDEO,990\n`),
    ]),
  };
}

const APP = "/apps/meisai/index.html";

const status = (page: Page) => page.getByRole("status").first();

for (const path of ["/rust", APP]) {
  test(`${path}: サンプルを集計し、選んだ明細に入れ替える。明細は送信も保存もしない`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const sent: string[] = [];
    page.on("request", (request) => {
      const url = request.url();
      if (request.method() !== "GET" || url.includes("VIDEO")) sent.push(url);
    });

    await page.goto(path);
    await expect(status(page)).toContainText("30件を集計しました");
    await expect(page.getByText("ジム駅前").first()).toBeVisible();

    await page
      .locator('input[type="file"]')
      .setInputFiles(["09", "10", "11"].map(monthlyCsv));
    await expect(status(page)).toContainText("3件を集計しました");
    await expect(page.getByText("3か月連続").first()).toBeVisible();
    await expect(page.getByText("ジム駅前")).toHaveCount(0);
    expect(errors).toEqual([]);
    expect(sent).toEqual([]);
    const saved = await page.evaluate(() =>
      JSON.stringify([localStorage, sessionStorage]),
    );
    expect(saved).not.toContain("VIDEO");
  });
}

test("書き換えた明細を、同じ名前のまま選び直せる", async ({ page }) => {
  // testInfo.outputPathはテスト名の日本語が入り、LANGによってはブラウザが開けない
  const path = join(tmpdir(), "meisai-e2e.csv");
  const pick = async (rows: string[]) => {
    await writeFile(path, ["日付,店名,金額", ...rows].join("\n"));
    const chooser = page.waitForEvent("filechooser");
    await page.locator('input[type="file"]').click();
    await (await chooser).setFiles(path);
  };

  await page.goto(APP);
  await expect(status(page)).toContainText("30件を集計しました");
  await pick(["2026/10/05,喫茶,990"]);
  await expect(status(page)).toContainText("1件を集計しました");
  await pick(["2026/10/05,喫茶,990", "2026/10/06,喫茶,990"]);
  await expect(status(page)).toContainText("2件を集計しました");
});

test("準備が終わる前に選んだ明細を、サンプルに置き換えない", async ({
  page,
}) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/meisai_bg.wasm", async (route) => {
    await held;
    await route.continue();
  });

  await page.goto(APP);
  await page.locator('input[type="file"]').setInputFiles([monthlyCsv("10")]);
  release();
  await expect(status(page)).toContainText("1件を集計しました");
  await expect(page.getByText("VIDEO").first()).toBeVisible();
});

test("公開するページの図で、明細を選んでも通信が増えない", async ({ page }) => {
  await page.goto("/rust/web/publish");
  const pick = page.getByRole("button", { name: "架空の明細を選ぶ" });
  // 画面は、近くまで送ったときに読み込まれる
  await pick.scrollIntoViewIfNeeded();
  await pick.click();
  await expect(page.getByText("明細を選んだあとの通信: 0件")).toBeVisible();
  await expect(
    page
      .frameLocator('iframe[title="公開する画面（明細アプリ）"]')
      .getByRole("status")
      .first(),
  ).toContainText("3件を集計しました");
});

test("途中のページから、前のページまでの全コードを開ける", async ({ page }) => {
  await page.goto("/rust/errors/file");
  await page.getByRole("link", { name: /までの全コード$/ }).click();
  await expect(page).toHaveURL(/\/rust\/errors\/result#/);
  await expect(
    page.getByRole("button", { name: /src\/csv\.rs/ }),
  ).toBeInViewport();
});

test("別のページの途中の節へのリンクで、その節に着く", async ({ page }) => {
  await page.goto("/rust/web/raises");
  await page
    .getByRole("main")
    .getByRole("link", { name: "STEP 9", exact: true })
    .click();
  await expect(page).toHaveURL(/\/rust\/errors\/file#own-file$/);
  await expect(
    page.getByRole("heading", { name: "自分の明細で動かす" }),
  ).toBeInViewport();
});
