import { expect, test } from "@playwright/test";
import { collectProblems, openDemo, PATIENT } from "./demo";

test("回る灯のデモ: エラーなく描け、決め方と枚数の操作が効く", async ({ page }) => {
  const problems = collectProblems(page);
  const demo = await openDemo(page, "/threejs/basics/animation");
  const turning = page.getByText("灯が1秒に回る角度");
  await expect(turning).toHaveText("灯が1秒に回る角度: 約34度");

  // 1枚ごとに足す決め方では、1秒に描く枚数を減らすと、回る角度も減る
  await page.getByRole("button", { name: "1枚ごとに決まった角度を足す", exact: true }).click();
  await page.getByRole("slider", { name: "1秒に描く枚数" }).press("Home");
  await expect(turning).toHaveText("灯が1秒に回る角度: 約6度");

  const drawn = await demo.evaluate(() => window.demoRecord.frames);
  await demo.waitForFunction((count) => window.demoRecord.frames > count, drawn, PATIENT);
  await expect(demo.locator("#error")).toBeEmpty();
  expect(problems).toEqual([]);
});

test("実践編のデモ（灯台守の家）: 模型を読み込んで描け、部屋と名前の札を切り替えられる", async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto("/threejs/practical/r3f-drei");
  const start = page.getByRole("button", { name: "名前の札", exact: true });
  await start.scrollIntoViewIfNeeded();
  await expect(page.getByRole("img", { name: /^3Dの表示: 灯台守の家/ })).toBeVisible(PATIENT);
  await expect(page.getByText("3Dの表示を準備しています")).toHaveCount(0, PATIENT);

  // 札は模型の部品の子なので、模型のファイルが読めていないと出ない
  await start.click();
  await expect(page.getByText("救命浮き輪", { exact: true })).toBeVisible(PATIENT);
  await page.getByRole("button", { name: "夕暮れの空", exact: true }).click();
  await expect(page.getByRole("button", { name: "夕暮れの空", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(problems).toEqual([]);
});
