import { expect, test, type Locator } from "@playwright/test";
import { collectProblems, PATIENT } from "./demo";

const PATH = "/threejs/modeling/crane";

/** スライダーを、キーボードで狙った値まで動かす */
async function slide(region: Locator, name: string, value: number) {
  const slider = region.getByRole("slider", { name });
  const read = async () => Number(await slider.getAttribute("aria-valuenow"));
  for (let left = value - await read(); left !== 0; left = value - await read()) {
    await slider.press(`${Math.abs(left) >= 10 ? "Shift+" : ""}Arrow${left > 0 ? "Right" : "Left"}`);
  }
}

test("壊れたクレーンの演習: 動かした姿勢が模型を替えても残り、答え合わせができる", async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto(PATH);
  const exercise = page.getByRole("region", { name: "壊れた模型を見分ける演習" });
  await exercise.scrollIntoViewIfNeeded();
  await expect(exercise.getByText("3Dの表示を準備しています")).toHaveCount(0, PATIENT);
  await expect(exercise.getByRole("img", { name: /^3Dの表示: クレーンA/ })).toBeVisible(PATIENT);

  // 腕が水平のときは、フックが地面に当たらない長さまでしか伸びない。腕を下ろすと、長さも戻る
  const rope = exercise.getByRole("slider", { name: "ロープの長さ" });
  await rope.press("End");
  await expect(rope).toHaveAttribute("aria-valuenow", "6");
  await slide(exercise, "腕の角度", 60);
  await rope.press("End");
  await expect(rope).toHaveAttribute("aria-valuenow", "18");
  await exercise.getByRole("slider", { name: "腕の角度" }).press("Home");
  await expect(rope).toHaveAttribute("aria-valuenow", "6");

  await slide(exercise, "腕の角度", 30);
  await exercise.getByRole("radio", { name: "腕の原点が、根元にない" }).check();
  await exercise.getByRole("button", { name: "検査して答え合わせ" }).click();
  await expect(exercise.getByRole("status")).toContainText(/^正解：/);
  await expect(exercise.getByRole("listitem").filter({ hasText: "不合格" })).toHaveCount(3);
  await expect(exercise.getByText("6つのうち1つを検査、1つ正解")).toBeVisible();
  await exercise.getByRole("button", { name: "次のクレーンを見る" }).click();
  await expect(exercise.getByRole("img", { name: /^3Dの表示: クレーンB/ })).toBeVisible(PATIENT);
  await expect(exercise.getByRole("slider", { name: "腕の角度" })).toHaveAttribute("aria-valuenow", "30");
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("荷役の画面: 画面に出る数値だけを頼りに、キーボードで荷物を1つ積める", async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto(PATH);
  const work = page.getByRole("region", { name: "荷物を船に積む操作" });
  await work.scrollIntoViewIfNeeded();
  const status = work.getByRole("status"), rope = work.getByRole("slider", { name: "ロープの長さ" });

  const aim = async (goal: string) => {
    const [, turn, reach] = /旋回 (-?\d+)度・中心から ([\d.]+)m/.exec(await work.getByRole("definition").nth(1).innerText()) ?? [];
    await expect(work.getByText(goal, { exact: true })).toBeVisible();
    await rope.press("Home");
    await slide(work, "腕の角度", Math.round((Math.acos((Number(reach) - 1.5) / 16) * 180) / Math.PI));
    await slide(work, "旋回", Number(turn));
    await rope.press("End");
    await expect(status).toContainText("当たる手前で止めました");
  };

  await work.getByRole("button", { name: "つかむ" }).click();
  await expect(status).toContainText("つかめる荷物がありません");
  await aim("次の荷物");
  await work.getByRole("button", { name: "つかむ" }).click();
  await expect(status).toContainText("荷物2をつかみました");
  await aim("置く場所");
  await work.getByRole("button", { name: "放す" }).click();
  await expect(status).toContainText("荷物2を船倉に置きました。残りは2つです。");
  await expect(work.getByText("3つのうち1つを積んだ")).toBeVisible();
  expect(problems).toEqual([]);
});

test("ロープの課題: 腕先を逆に回すと、正解になり、結果の枠でエラーが出ない", async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto(PATH);
  const editor = page.locator("textarea").last();
  await editor.scrollIntoViewIfNeeded();
  const code = await editor.inputValue();
  // 採点は、結果の枠が動き終わるのを待たない。描き終わった合図として、フックと腕の先の横のずれを枠に残す
  await editor.fill(code
    .replace("tip.rotation.x = 0;", "tip.rotation.x = lift;")
    .replace("  renderer.render(scene, camera);\n});", `  renderer.render(scene, camera);
  const at = (name) => crane.getObjectByName(name).getWorldPosition(new THREE.Vector3());
  document.body.dataset.slip = Math.abs(at('Hook').z - at('Tip').z).toFixed(2);
});`));
  const result = page.frameLocator("iframe").last();
  await expect(result.locator("body")).toHaveAttribute("data-slip", "0.00", PATIENT);
  await expect(result.locator("#error")).toBeEmpty();
  await page.getByRole("button", { name: "チェックする" }).last().click();
  await expect(page.getByText("正解", { exact: true }).last()).toBeVisible(PATIENT);
  expect(problems).toEqual([]);
});
