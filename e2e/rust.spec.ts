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

const status = (page: Page) => page.getByRole("status").first();

for (const path of ["/rust", "/apps/meisai/index.html"]) {
  test(`${path}: サンプルを集計し、選んだ明細に入れ替える`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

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
  });
}
