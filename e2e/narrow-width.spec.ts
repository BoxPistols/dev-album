import { expect, test } from "@playwright/test";

/**
 * スマートフォンの幅（390px）で、ページが横に動かないこと。
 * 横に長いコードや表は、その枠の中だけが動く。
 * 全ページは重いので、はみ出し方の種類ごとに1ページずつ選ぶ。
 */
const PAGES = [
  // 段組みの中の長いコード
  "/ai-ml/jev/jev-advanced",
  // 文中の長いコード
  "/learning/sources/official-catchup",
  // 行より長い見出し
  "/claude-code/agent-extensions/custom-skills",
  // 幅を決めた札と説明の横並び
  "/claude-code/claude-intro/slash-commands",
  // 1つの文節が行より長い一覧
  "/security/intro/law-ethics",
];

test.use({ viewport: { width: 390, height: 844 } });

for (const path of PAGES) {
  test(`390px幅で横にはみ出さない: ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth))
      .toBeLessThanOrEqual(0);
  });
}
