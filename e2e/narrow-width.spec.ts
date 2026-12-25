import { expect, test, type Page } from "@playwright/test";
import { pages } from "../client/src/lib/navigation";

/**
 * 狭い幅で、ページが横に動かず、表の右の列が枠で切れないこと。
 * 横に長いコードや表は、その枠の中だけが動く。
 * サイトの設定で文字を「大」にしたときと、段組みのカードから文字が出ないことも見る。
 * 全ページは重いので、ふだんは、はみ出し方の種類ごとに選んだページだけを見る。
 * NARROW_ALL=1を付けると、全ページを見る。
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
// 教材の一覧に載らないページは、PAGESから足す
const ALL_PAGES = [...new Set([...pages.map((p) => p.path), ...PAGES])];
const NARROW_WIDTHS = [320, 375, 390];
// トップは、768pxで横の目次が出て本文の幅が狭くなるので、その前後と広い幅も見る
const TOP_WIDTHS = [320, 375, 640, 767, 768, 772, 788, 804, 928, 1024, 1280];
// 設定で文字を「大」（18px）にすると、同じ幅に入る文字が減る。直した形ごとに、はみ出しやすい幅だけを見る
const LARGE_TEXT_PAGES: [path: string, widths: number[]][] = [
  // 768px前後の段組みの中の札と見出し
  ["/", [320, 768, 772, 780, 1024]],
  ["/react", [768]],
  // 記号と横に並ぶ文
  ["/git", [320]],
  ["/git/ai-agent/claude-code-setup", [320]],
  ["/react/nextjs-practice/server-actions", [320, 768]],
  // 幅を決めた名前と説明の横並び
  ["/claude-code/best-practices/testing-debugging", [768]],
  // 札の段組み
  ["/ux-design/research/persona-journey", [375, 768]],
  // 表
  ["/go/practice/testing", [320]],
];
// 768pxでは、横の目次が出て本文が狭くなり、段組みのカードから文字が出やすい
const CARD_PAGES = [
  "/react",
  "/ux-design/ux-foundations/design-process",
  "/ux-design/research/persona-journey",
  // 札と英語入りの見出しの段組み
  "/devflow/devops/dora",
  // 印と横に並ぶ長い語
  "/react/css-basics/css-in-js",
  // 640pxから2列にする入口のカード
  "/ux-design",
  // 横に並ぶ流れ図
  "/ux-design/ux-foundations/design-thinking",
];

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

/** 枠線のある箱の右へ出ている文字を返す。無ければ空。隣のカードに隠れて読めなくなるが、ページは横に動かない */
function findTextOutsideCard(page: Page) {
  return page.evaluate(() => {
    const found: string[] = [];
    const texts = document.createTreeWalker(
      document.querySelector("#root")!,
      NodeFilter.SHOW_TEXT,
    );
    while (texts.nextNode()) {
      const text = texts.currentNode;
      if (!text.textContent?.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(text);
      const { right } = range.getBoundingClientRect();
      for (let el = text.parentElement; el; el = el.parentElement) {
        const style = getComputedStyle(el);
        // 中だけが動く枠、省略記号で切る文字、読み上げだけの文字は、はみ出しではない
        if (style.overflowX !== "visible" && style.display !== "inline") break;
        if (style.display === "inline" || parseFloat(style.borderRightWidth) === 0) continue;
        if (right > el.getBoundingClientRect().right + 1) {
          found.push(text.textContent.trim().slice(0, 40));
        }
        break;
      }
    }
    return found;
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

for (const path of process.env.NARROW_ALL ? ALL_PAGES : PAGES) {
  test(`狭い幅で横にはみ出さない: ${path}`, async ({ page }) => {
    await expectNoOverflow(page, path, NARROW_WIDTHS);
  });
}

test("トップは、狭い幅から広い幅まで横にはみ出さない", async ({ page }) => {
  await expectNoOverflow(page, "/", TOP_WIDTHS);
});

for (const [path, widths] of LARGE_TEXT_PAGES) {
  test(`文字を「大」にしても横にはみ出さない: ${path}`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("font-size", "large"));
    await expectNoOverflow(page, path, widths);
    await expect(page.locator("html")).toHaveCSS("font-size", "18px");
  });
}

for (const path of CARD_PAGES) for (const size of ["medium", "large"]) {
  test(`段組みのカードから文字が出ない（文字${size}）: ${path}`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem("font-size", value), size);
    await page.setViewportSize({ width: 768, height: 844 });
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    await expect.poll(() => findTextOutsideCard(page)).toEqual([]);
  });
}

test("文字を「大」にしても、下の操作バーの案内が重ならない", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("font-size", "large"));
  await page.setViewportSize({ width: 768, height: 844 });
  await page.goto("/security/access/csrf");
  const key = page.locator("kbd:visible", { hasText: /\+K$/ });
  const label = page.getByText("ページ", { exact: true }).filter({ visible: true });
  await expect(key).toBeVisible();
  await expect
    .poll(async () => {
      const [left, right] = [await label.boundingBox(), await key.boundingBox()];
      const text = await label.evaluate((el) => el.scrollWidth - el.clientWidth);
      return left && right ? left.x + left.width + text <= right.x : null;
    })
    .toBe(true);
});

test("攻撃の流れの図は、本文の幅が狭い間は縦に並べる", async ({ page }) => {
  await page.goto("/security/access/csrf");
  const step = page.getByRole("listitem").filter({ hasText: "ショップのサーバー" }).first();
  for (const [width, min] of [[768, 300], [1024, 120]]) {
    await page.setViewportSize({ width, height: 844 });
    await expect
      .poll(async () => (await step.boundingBox())?.width ?? 0, { message: `幅${width}px` })
      .toBeGreaterThan(min);
  }
});

test("動きを減らす設定でも、図をふだんと同じ大きさで描く", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 844 });
  const widths: number[] = [];
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    await page.emulateMedia({ reducedMotion });
    await page.goto("/api/rest-design/status-codes");
    // 測っている間の一時的な図は、本文の外（bodyの直下）に作られる
    const figure = page.locator('main svg[id^="mermaid-"][viewBox]').first();
    await expect(figure).toBeVisible();
    widths.push(await figure.evaluate((el) => (el as SVGSVGElement).viewBox.baseVal.width));
  }
  expect(Math.abs(widths[1] - widths[0])).toBeLessThan(widths[0] * 0.05);
});
