import { expect, test } from "@playwright/test";
import { collectProblems, isStill, openDemo, PATIENT, sentTo, timePasses, waitAbove } from "./demo";

// voyageは部品をすべて使うので、2ページを見れば後半のデモの部品は一通り動く
for (const slug of ["sky", "voyage"]) {
  test(`海のデモ（${slug}）: エラーなく描け、止める・値の変更・全画面が効く`, async ({ page }) => {
    test.setTimeout(240_000);   // GPUの無い環境では、1枚描くのに時間がかかる
    const problems = collectProblems(page);
    const demo = await openDemo(page, `/threejs/ocean/${slug}`);
    await timePasses(demo);

    await page.getByRole("button", { name: "止める", exact: true }).click();
    await expect.poll(() => isStill(demo), PATIENT).toBe(true);

    // 止めている間も、値は届く
    const [cover] = await sentTo(demo, "uCover");
    await page.getByRole("slider", { name: "雲の量" }).press("ArrowRight");
    await waitAbove(demo, "uCover", cover);

    await page.getByRole("button", { name: "全画面", exact: true }).click();
    await expect.poll(() => page.evaluate(() => document.fullscreenElement?.tagName), PATIENT).toBe("IFRAME");
    await expect(demo.locator("canvas").first()).toBeFocused(PATIENT);   // そのまま矢印キーで見回せる
    await page.evaluate(() => document.exitFullscreen());

    await page.getByRole("button", { name: "動かす", exact: true }).click();
    await timePasses(demo);

    await expect(demo.locator("#error")).toBeEmpty();
    expect(problems).toEqual([]);
  });
}

test("前半のデモ: クリックするまでは、3Dの上でホイールを回してもページが動く", async ({ page }) => {
  const demo = await openDemo(page, "/threejs/ocean/gerstner");
  const canvas = demo.locator("canvas").first();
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
    const demo = await openDemo(page, "/threejs/ocean/gerstner");
    const distance = async () => Math.hypot(...(await sentTo(demo, "cameraPosition")));

    const box = (await demo.locator("canvas").first().boundingBox())!;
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
