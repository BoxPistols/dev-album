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

test("実践編のデモ（灯台の島）: エラーなく描け、太陽の高さと置く部品を変えられる", async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto("/threejs/practical/portfolio-scene");
  const caption = page.getByRole("button", { name: "文字を重ねる", exact: true });
  await caption.scrollIntoViewIfNeeded();
  await expect(page.getByRole("img", { name: /^3Dの表示: 夕暮れの海に立つ、灯台の島/ })).toBeVisible(PATIENT);
  await expect(page.getByText("3Dの表示を準備しています")).toHaveCount(0, PATIENT);

  await caption.click();
  // 同じ文が、本文に載せたコードの中にもある
  await expect(page.getByRole("paragraph").filter({ hasText: /^海辺の宿、灯台の島$/ })).toBeVisible(PATIENT);
  // 太陽を沈めると、空・日差し・影・映り込みを全部作り直す
  await page.getByRole("slider", { name: "太陽の高さ" }).press("Home");
  await expect(page.getByRole("slider", { name: "太陽の高さ" })).toHaveAttribute("aria-valuenow", "-4", PATIENT);
  // 島を外すと、GPUに置いた島の形と模型を片付ける
  const land = page.getByRole("button", { name: "島", exact: true });
  await land.click();
  await expect(land).toHaveAttribute("aria-pressed", "false", PATIENT);
  await land.click();
  await expect(land).toHaveAttribute("aria-pressed", "true", PATIENT);
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(problems).toEqual([]);
});

// 幅480pxの画面で、1番の浮きの赤い円すいが映る場所。枠の幅と高さに対する割合で持つ
const BUOY = { x: 0.886, y: 0.485 };

test("実践編のデモ（航路の浮き）: エラーなく描け、ボタンと3Dのクリックが同じ灯を変える", async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto("/threejs/practical/r3f-basics");
  const nearest = page.getByRole("button", { name: "1番（赤・円すい）", exact: true });
  await nearest.scrollIntoViewIfNeeded();
  const view = page.getByRole("img", { name: /^3Dの表示: 夕暮れの航路に、灯をともす/ });
  await expect(view).toBeVisible(PATIENT);
  await expect(page.getByText("3Dの表示を準備しています")).toHaveCount(0, PATIENT);

  await nearest.click();
  await expect(nearest).toHaveAttribute("aria-pressed", "false", PATIENT);
  // 浮きの数を1つにすると、ほかの浮きの部品とボタンが消える
  await page.getByRole("slider", { name: "浮きの数" }).press("Home");
  await expect(page.getByRole("button", { name: /番（/ })).toHaveCount(1, PATIENT);

  // 3Dの浮きを押しても、同じ灯がつく
  await view.scrollIntoViewIfNeeded();
  const box = await view.boundingBox();
  if (!box) throw new Error("3Dの枠が見つからない");
  await page.mouse.click(box.x + box.width * BUOY.x, box.y + box.height * BUOY.y);
  await expect(nearest).toHaveAttribute("aria-pressed", "true", PATIENT);
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(problems).toEqual([]);
});
