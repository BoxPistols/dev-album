import { expect, test, type Frame } from "@playwright/test";
import { collectProblems, isStill, openDemo, PATIENT, timePasses } from "./demo";

/** カメラが進んでいる方角。機体を後ろから追うので、機体の進む方角とほぼ同じになる */
async function headingOf(demo: Frame) {
  const moved = await demo.waitForFunction(() => {
    const [x, , z] = window.demoRecord.sent.cameraPosition;
    const from = ((window as { from?: number[] }).from ??= [x, z]);
    const way = [x - from[0], z - from[1]];
    if (Math.hypot(...way) < 5) return null;
    delete (window as { from?: number[] }).from;
    return way;
  }, null, PATIENT);
  const [x, z] = (await moved.jsonValue())!;
  return Math.atan2(x, z);
}
const turned = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

// ゲームは、島・機体・飛び方・カメラ・計器の部品をすべて使う
test("飛行ゲーム: キーで始めて左へ曲がり、Escで自動操縦に戻る", async ({ page }) => {
  const problems = collectProblems(page);
  const demo = await openDemo(page, "/threejs/game-dev/hud-gameloop");
  const news = demo.getByRole("status");

  await demo.locator("canvas").first().focus();
  await page.keyboard.press("Space");
  await expect(news).toHaveText("最初の輪へ", PATIENT);

  const straight = await headingOf(demo);
  await page.keyboard.down("ArrowLeft");
  await expect.poll(async () => turned(straight, await headingOf(demo)), PATIENT).toBeGreaterThan(0.2);   // 左が正
  await page.keyboard.up("ArrowLeft");

  await page.keyboard.press("Escape");
  await expect(news).toHaveText("自動操縦に戻りました", PATIENT);

  await page.getByRole("button", { name: "止める", exact: true }).click();
  await expect.poll(() => isStill(demo), PATIENT).toBe(true);
  await expect(demo.locator("#error")).toBeEmpty();
  expect(problems).toEqual([]);
});

const PAGES = [
  { slug: "aircraft", sliders: ["上下の向き", "傾き", "左右の向き", "出力"] },
  { slug: "terrain", sliders: ["山の高さ", "溝の深さ", "細かいノイズ"] },
  { slug: "physics", sliders: ["出力", "揚力係数", "重力"] },
  { slug: "camera", sliders: ["距離", "高さ", "遅れ"] },
];
for (const { slug, sliders } of PAGES) {
  test(`開発編のデモ（${slug}）: エラーなく描け、操作のスライダーがそろう`, async ({ page }) => {
    const problems = collectProblems(page);
    const demo = await openDemo(page, `/threejs/game-dev/${slug}`);
    await timePasses(demo);
    for (const name of sliders) await expect(page.getByRole("slider", { name, exact: true })).toBeVisible();
    await expect(demo.locator("#error")).toBeEmpty();
    expect(problems).toEqual([]);
  });
}
