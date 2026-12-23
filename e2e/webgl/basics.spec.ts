import { expect, test, type Frame, type Page } from "@playwright/test";
import { collectProblems, framesPass, openDemo, PATIENT, sentTo, waitAbove } from "./demo";

// 基礎編・応用編のデモ。ページの操作が、枠の中の3Dまで届くかを、枠の中に出る値の文字で確かめる

interface Check {
  path: string;
  demo: string;
  /** ページの側の操作 */
  act: (page: Page) => Promise<void>;
  /** 操作の前と後に、枠の中に出ている文字 */
  before: string | RegExp;
  after: string | RegExp;
}

const slide = (name: string, key: "Home" | "End") => async (page: Page) => {
  await page.getByRole("slider", { name, exact: true }).press(key);
};
const push = (name: string) => async (page: Page) => {
  await page.getByRole("button", { name, exact: true }).click();
};

const CHECKS: Check[] = [
  {
    path: "/threejs/basics/scene", demo: "灯台を回し、灯室だけを持ち上げる",
    act: slide("全体の向き", "End"), before: /親：灯台\s*position\.y 0\.00\s*rotation\.y 0\.00/, after: /親：灯台\s*position\.y 0\.00\s*rotation\.y 3\.14/,
  },
  {
    path: "/threejs/basics/camera", demo: "カメラに写る範囲を、外から見る",
    act: slide("奥の限界", "End"), before: /奥の限界\s10\.0/, after: /奥の限界\s14\.0/,
  },
  {
    path: "/threejs/basics/geometry", demo: "分割数と、面の向きを変えて見る",
    act: slide("周りの分割数", "End"), before: /三角形\s120枚/, after: /三角形\s3,?968枚/,
  },
  {
    path: "/threejs/applied/responsive", demo: "幅を変えられる画面に、3基の灯台を写す",
    act: slide("画面の幅", "Home"), before: /画面\s\d{3}×/, after: /画面\s1?\d{2}×/,
  },
  {
    path: "/threejs/applied/orbit-controls", demo: "カメラから見た絵と、外から見たカメラの動き",
    act: slide("いちばん遠い距離", "Home"), before: /距離\s5\.2/, after: /距離\s5\.0/,
  },
];

const shown = (demo: Frame) => demo.locator("body");

for (const { path, demo: title, act, before, after } of CHECKS) {
  test(`${path}: エラーなく描け、操作が3Dに届く`, async ({ page }) => {
    const problems = collectProblems(page);
    const demo = await openDemo(page, path, title);
    await expect(shown(demo)).toContainText(before, PATIENT);
    await act(page);
    await expect(shown(demo)).toContainText(after, PATIENT);
    await expect(demo.locator("#error")).toBeEmpty();
    expect(problems).toEqual([]);
  });
}

test("/threejs/basics/light: 光の種類を1つ選ぶと、枠が1つになる", async ({ page }) => {
  const problems = collectProblems(page);
  const demo = await openDemo(page, "/threejs/basics/light", "光の種類を1つずつ当てる");
  await expect(demo.getByText(/^スポットライト/)).toBeVisible(PATIENT);
  await push("点光源")(page);
  await expect(demo.getByText(/^スポットライト/)).toBeHidden(PATIENT);
  await expect(demo.getByText(/^点光源/)).toBeVisible();
  await expect(demo.locator("#error")).toBeEmpty();
  expect(problems).toEqual([]);
});

test("/threejs/applied/interaction: 枠の中のボタンで選んだ部品の説明が出る", async ({ page }) => {
  const problems = collectProblems(page);
  const demo = await openDemo(page, "/threejs/applied/interaction", "部品に触れると名前が、選ぶと説明が出る");
  await expect(demo.locator("#card")).toContainText("塔", PATIENT);
  await demo.getByRole("button", { name: "屋根", exact: true }).press("Enter");
  await expect(demo.locator("#card")).toContainText("屋根", PATIENT);
  await expect(demo.locator("#error")).toBeEmpty();
  expect(problems).toEqual([]);
});

test("/threejs/applied/model-loading: 模型を読み込み、部品の三角形の数が出る", async ({ page }) => {
  const problems = collectProblems(page);
  const demo = await openDemo(page, "/threejs/applied/model-loading", "灯台守の家。部品の一覧・動き・夜の明かり");
  await expect(demo.locator("#parts summary").first()).toHaveText(/House44,460/, PATIENT);
  await push("夜にして、明かりをつける")(page);
  // 夜は、トーンマッピングの露出を0.8から1.4へ上げる
  await waitAbove(demo, "toneMappingExposure", 1.3);
  await expect(demo.locator("#error")).toBeEmpty();
  expect(problems).toEqual([]);
});

test("/threejs/applied/post-processing: にじみのパスを通して、エラーなく描ける", async ({ page }) => {
  const problems = collectProblems(page);
  const demo = await openDemo(page, "/threejs/applied/post-processing", "夜の灯台。にじみの途中の絵を見る");
  const strength = page.getByRole("slider", { name: "強さ", exact: true });
  await strength.press("End");
  // UnrealBloomPassのシェーダーが受け取る値。スライダーの右端まで上がる
  await demo.waitForFunction(() => window.demoRecord.sent.bloomStrength?.[0] === 1.5, null, PATIENT);
  await expect(demo.locator("#error")).toBeEmpty();
  expect(problems).toEqual([]);
});

// 重ね描きのデモは、上限の枚数まで重ねたら描くのを休む。countは、画面に出すときに渡す、重ねた枚数。
// 上限は、GPUの無い環境で48枚、ある環境で160枚
const LAST_LAYER = 47;

/** 重ね終わって、枚数が増えなくなるまで待つ */
async function layersSettle(demo: Frame) {
  await waitAbove(demo, "count", LAST_LAYER);
  let before = 0;
  let [now] = await sentTo(demo, "count");
  while (now !== before) {
    await framesPass(demo, 5);
    before = now;
    [now] = await sentTo(demo, "count");
  }
}

test("/threejs/applied/interaction: 画面の外で枠の大きさが変わって戻っても、もう一度描く", async ({ page }) => {
  const demo = await openDemo(page, "/threejs/applied/interaction", "部品に触れると名前が、選ぶと説明が出る");
  await layersSettle(demo);
  const width = await demo.evaluate(() => window.innerWidth);
  // 画面の外に出たことは、少し遅れてデモに届く。届く前に大きさを変えると描き直すので、何回か待つ
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await framesPass(demo, 10);
  await page.setViewportSize({ width: 420, height: 800 });
  await demo.waitForFunction((before) => window.innerWidth < before, width);
  await framesPass(demo, 10);
  await page.setViewportSize({ width: 480, height: 800 });
  await demo.waitForFunction((before) => window.innerWidth === before, width);
  await framesPass(demo, 10);
  await demo.evaluate(() => { window.demoRecord.sent.count = [0]; });
  await (await demo.frameElement()).scrollIntoViewIfNeeded();
  await waitAbove(demo, "count", 0);
});

test.describe("画素の比が端数の画面", () => {
  test.use({ deviceScaleFactor: 1.25 });

  test("/threejs/basics/camera: 重ね描きが、最後の枚数まで進む", async ({ page }) => {
    const demo = await openDemo(page, "/threejs/basics/camera", "カメラに写る範囲を、外から見る");
    await waitAbove(demo, "count", LAST_LAYER);
  });
});
