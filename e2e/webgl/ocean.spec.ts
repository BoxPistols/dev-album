import { expect, test } from "@playwright/test";
import { collectProblems, demoCanvas, demoFrame, isStill, readDemo, recordDemo, showDemo, startDemo, timeOf } from "./demo";

// voyageは部品をすべて使うので、このページを実際に描けば部品の全体を確かめられる
for (const slug of ["sky", "voyage"]) {
  test(`海のデモ（${slug}）: エラーなく描け、止める・値の変更・全画面が効く`, async ({ page }) => {
    test.setTimeout(120_000);   // GPUの無い環境では、1枚描くのに時間がかかる
    const problems = collectProblems(page);
    await recordDemo(page);
    await page.goto(`/threejs/ocean/${slug}`);
    await startDemo(page);

    await page.getByRole("button", { name: "止める", exact: true }).click();
    await expect.poll(() => isStill(page), { timeout: 30_000 }).toBe(true);

    // 止めている間も、値は届く
    const [cover] = (await readDemo(page)).sent.uCover;
    await page.getByRole("slider", { name: "雲の量" }).press("ArrowRight");
    await expect.poll(async () => (await readDemo(page)).sent.uCover[0], { timeout: 30_000 }).toBeGreaterThan(cover);

    const stopped = await timeOf(page);
    await page.getByRole("button", { name: "動かす", exact: true }).click();
    await expect.poll(() => timeOf(page), { timeout: 30_000 }).toBeGreaterThan(stopped);

    await page.getByRole("button", { name: "全画面", exact: true }).click();
    await expect.poll(() => page.evaluate(() => document.fullscreenElement?.tagName)).toBe("IFRAME");
    await expect(demoCanvas(page)).toBeFocused();   // そのまま矢印キーで見回せる
    await page.evaluate(() => document.exitFullscreen());

    await expect(demoFrame(page).locator("#error")).toBeEmpty();
    expect(problems).toEqual([]);
  });
}

test("前半のデモ: クリックするまでは、3Dの上でホイールを回してもページが動く", async ({ page }) => {
  await page.goto("/threejs/ocean/gerstner");
  const canvas = demoCanvas(page);
  await showDemo(page);
  await canvas.hover();
  const before = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before);

  await canvas.click();
  const clicked = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 100);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(clicked);
});

test.describe("指での操作", () => {
  test.use({ hasTouch: true });

  test("前半のデモ: 2本の指を広げると近づき、狭めると離れる", async ({ page }) => {
    const problems = collectProblems(page);
    await recordDemo(page);
    await page.goto("/threejs/ocean/gerstner");
    const canvas = demoCanvas(page);
    await showDemo(page);
    const distance = async () => Math.hypot(...((await readDemo(page)).sent.cameraPosition ?? [0]));
    await expect.poll(distance, { timeout: 15_000 }).toBeGreaterThan(0);

    const box = (await canvas.boundingBox())!;
    const devtools = await page.context().newCDPSession(page);
    const fingers = (gap: number) => [-1, 1].map((side, id) => ({
      id, x: box.x + box.width / 2 + side * gap, y: box.y + box.height / 2 + side * gap * 0.6,
    }));
    const pinch = async (gaps: number[]) => {
      await devtools.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: fingers(gaps[0]) });
      for (const gap of gaps.slice(1)) await devtools.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: fingers(gap) });
      await devtools.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };
    const first = await distance();
    await pinch([30, 40, 50, 60]);
    await expect.poll(distance).toBeLessThan(first * 0.8);
    const near = await distance();
    await pinch([60, 50, 40, 30]);
    await expect.poll(distance).toBeGreaterThan(near * 1.3);
    expect(problems).toEqual([]);
  });
});
