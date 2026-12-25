import { expect, test, type Page } from "@playwright/test";
import { pages } from "../client/src/lib/navigation";

/**
 * 狭い幅で、ページが横に動かず、表の右の列が枠で切れないこと。
 * 横に長いコードや表は、その枠の中だけが動く。
 * 全ページは重いので、ふだんは、はみ出し方の種類ごとに選んだページだけを見る。
 * NARROW_ALL=1を付けると、一覧に載る全ページを見る。
 */
// 件数が多いので、CIの組分けで1件ずつ分けられるようにする
test.describe.configure({ mode: "parallel" });

const PAGES = [
  // 段組みの中の長いコード
  "/ai-ml/jev/jev-advanced",
  // 文中の長いコード
  "/learning/sources/official-catchup",
  // 1つの文節が行より長い一覧
  "/security/intro/law-ethics",
  // 幅を決めた札と説明の横並び
  "/claude-code/claude-intro/slash-commands",
  "/claude-code/claude-core/context-management",
  "/claude-code/claude-core/token-optimization",
  "/claude-code/ide-agent-teams/plugins-ecosystem",
  "/react/nextjs-advanced/next15-ppr",
  // 行より長い見出し。番号や記号と横に並ぶ物を含む
  "/api/quality/security",
  "/git/advanced/integration",
  "/git/github/first-repo",
  "/git/workflow/push-pull",
  "/ux-design/for-designers/ai-collaboration-with-tokens",
  // 見出しと、ファイル名や札の横並び
  "/claude-code/agent-extensions/custom-skills",
  "/ux-design/ui-design/design-system",
  // 文字の長いボタン
  "/git",
  "/git/ai-agent/claude-code-setup",
  "/git/react/setup",
  // 表
  "/ai-ml/jev/jev-chart-picker-app",
  "/api/quality/contract-testing",
  "/api/basics/http",
  // 教材の一覧に載らないページの表
  "/policy/chat-quota",
  // 横に並ぶ図と、段組みの中の長い語
  "/ai-ml/ml-fundamentals/deep-learning",
  "/ux-design/research/persona-journey",
  // クイズの選択肢の長い語
  "/ai-ml/ai-overview/landscape",
  "/ai-ml/jev/jev-setup",
  "/git/flow-automation/templates",
  "/ux-design/ia-wireframe/wireframe",
  "/vue/nuxt-basics/routing-layouts",
];
const NARROW_WIDTHS = [320, 375, 390];
// トップは、768pxで横の目次が出て本文の幅が狭くなるので、その前後と広い幅も見る
const TOP_WIDTHS = [320, 375, 640, 767, 768, 772, 788, 804, 928, 1024, 1280];

/** 横にはみ出している物を返す。無ければ空 */
function findOverflow(page: Page) {
  return page.evaluate(() => {
    // 動かない枠（overflow: hidden）に入れた表は、ページが横に動かなくても、右の列が読めなくなる
    const cut = [...document.querySelectorAll("#root table")].filter((table) => {
      const box = table.parentElement;
      return (
        box !== null &&
        getComputedStyle(box).overflowX === "hidden" &&
        table.getBoundingClientRect().right > box.getBoundingClientRect().right + 1
      );
    });
    if (cut.length > 0) {
      return cut.map((table) => `表が枠で切れている: ${table.textContent?.slice(0, 40)}`);
    }

    const over = document.documentElement.scrollWidth - window.innerWidth;
    if (over <= 0) return [];
    const crosses = (el: Element) =>
      el.getBoundingClientRect().right > window.innerWidth;
    const ends = [...document.querySelectorAll("#root *")].filter(
      (el) => crosses(el) && ![...el.children].some(crosses),
    );
    return [
      `${over}pxはみ出している`,
      ...ends
        .slice(0, 5)
        .map((el) => `<${el.tagName.toLowerCase()}> ${el.textContent?.trim().slice(0, 40)}`),
    ];
  });
}

async function expectNoOverflow(page: Page, path: string, widths: number[]) {
  await page.goto(path);
  await expect(page.locator("h1").first()).toBeVisible();
  // 文字の幅で決まるので、字体を読み終えてから測る
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  for (const width of widths) {
    await page.setViewportSize({ width, height: 844 });
    await expect
      .poll(() => findOverflow(page), { message: `幅${width}px` })
      .toEqual([]);
  }
}

test.use({ viewport: { width: NARROW_WIDTHS[0], height: 844 } });

for (const path of process.env.NARROW_ALL ? pages.map((p) => p.path) : PAGES) {
  test(`狭い幅で横にはみ出さない: ${path}`, async ({ page }) => {
    await expectNoOverflow(page, path, NARROW_WIDTHS);
  });
}

test("トップは、狭い幅から広い幅まで横にはみ出さない", async ({ page }) => {
  await expectNoOverflow(page, "/", TOP_WIDTHS);
});
