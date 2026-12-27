import { expect, test } from "@playwright/test";
import { collectProblems, PATIENT } from "./demo";

const PATH = "/threejs/modeling/lighthouse";

test("壊れた模型の演習: 模型を読み込んで描け、道具を切り替え、答え合わせができる", async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto(PATH);
  const exercise = page.getByRole("region", { name: "壊れた模型を見分ける演習" });
  const check = exercise.getByRole("button", { name: "検査して答え合わせ" });
  // 3Dの枠は模型より先に見える。模型を読み込んで場面に置くまでは、準備中と出る
  const preparing = exercise.getByText("3Dの表示を準備しています");
  const showsModel = async (letter: string) => {
    await expect(exercise.getByRole("img", { name: new RegExp(`^3Dの表示: 灯台${letter}`) })).toBeVisible(PATIENT);
    await expect(preparing).toHaveCount(0, PATIENT);
  };
  await exercise.scrollIntoViewIfNeeded();
  await showsModel("A");
  await expect(check).toBeDisabled();

  // 正しい答えは、落ちた検査の記録と一緒に出る
  await exercise.getByRole("radio", { name: "面が抜けて、穴があいている" }).check();
  await check.click();
  await expect(exercise.getByRole("status")).toContainText("正解");
  await expect(exercise.getByRole("listitem").filter({ hasText: "不合格" })).toHaveCount(1);
  await expect(exercise.getByRole("listitem").filter({ hasText: "不合格" })).toContainText("閉じた形");

  // 答え合わせの後もキーボードの位置が残り、同じボタンで次の模型へ進める
  const next = exercise.getByRole("button", { name: "次の灯台を見る" });
  await expect(next).toBeFocused();
  await next.press("Enter");
  await expect(check).toBeFocused();
  await expect(check).toBeDisabled();
  await showsModel("B");

  // 模型が届くまでは準備中と出し続け、届いたら消す。道具は模型を替えても残る
  let release = () => {};
  const held = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/models/blender/scale.glb", async (route) => { await held; await route.continue(); });
  await exercise.getByRole("button", { name: "塔に1mの箱を足す" }).click();
  await exercise.getByRole("button", { name: "C", exact: true }).click();
  await expect(preparing).toBeVisible(PATIENT);
  release();
  await showsModel("C");
  await expect(exercise.getByRole("button", { name: "塔に1mの箱を足す" })).toHaveAttribute("aria-pressed", "true");
  await exercise.getByRole("radio", { name: "悪い所は無い" }).check();
  await check.click();
  await expect(exercise.getByRole("status")).toContainText("不正解。答えは「拡大率が適用されていない」");
  await expect(exercise.getByText("6つのうち2つを検査、1つ正解")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("仕様の表: コードの表示で、1行が記号ごとに改行されない", async ({ page }) => {
  await page.goto(PATH);
  const pipe = page.locator("pre .token.table").first();
  await expect(pipe).toHaveCSS("display", "inline");
});

test("沈んだ灯台の課題: 高さを書き換えると、正解になり、結果の枠でエラーが出ない", async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto(PATH);
  const editor = page.locator("textarea").last();
  await editor.scrollIntoViewIfNeeded();
  const code = await editor.inputValue();
  // 採点は、結果の枠が動き終わるのを待たない。描き終わった合図として、測り直した底の高さを枠に残す
  await editor.fill(code
    .replace("position.y = 0;", "position.y = -box.min.y;")
    .replace("scene, camera);\n});", "scene, camera);\n  document.body.dataset.bottom = new THREE.Box3().setFromObject(lighthouse).min.y.toFixed(2);\n});"));
  const result = page.frameLocator("iframe").last();
  await expect(result.locator("body")).toHaveAttribute("data-bottom", /^-?0\.00$/, PATIENT);
  await expect(result.locator("#error")).toBeEmpty();
  await page.getByRole("button", { name: "チェックする" }).last().click();
  await expect(page.getByText("正解", { exact: true }).last()).toBeVisible(PATIENT);
  await expect(result.locator("#error")).toBeEmpty();
  expect(problems).toEqual([]);
});
