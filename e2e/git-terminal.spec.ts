import { test, expect, type Page } from "@playwright/test";

// ============================================================
// Gitマニュアルの練習用の端末
// 出力の正しさは単体テストが本物のgitの記録と比べる。ここでは、実ブラウザでしか分からない
// キーボードの操作・画面の高さ・横のはみ出しを確かめる。仕様はspecs/git-terminal.md
// ============================================================

/** ページの上から数えたn番目の端末 */
const terminal = (page: Page, nth = 0) => {
  const log = page.getByRole("log", { name: "端末の出力" }).nth(nth);
  const input = page.getByLabel("コマンドの入力").nth(nth);
  return { log, input };
};

test("キーボードだけで進めても、入力欄の位置が動かない", async ({ page }) => {
  await page.goto("/git/workflow/commit");
  const { log, input } = terminal(page);
  await page.getByRole("button", { name: "hello.txtを作る" }).press("Enter");
  await input.focus();
  const top = () =>
    input.evaluate((el) =>
      Math.round(el.getBoundingClientRect().top + scrollY),
    );
  const before = await top();
  for (const line of [
    "git status",
    "git add hello.txt",
    'git commit -m "Add hello.txt file"',
  ]) {
    await page.keyboard.type(line);
    await page.keyboard.press("Enter");
    await expect(log).toContainText(line);
    await expect(input).toBeFocused();
    expect(await top()).toBe(before);
  }
  await expect(log).toContainText("create mode 100644 hello.txt");

  await page.keyboard.press("ArrowUp");
  await expect(input).toHaveValue('git commit -m "Add hello.txt file"');
  await input.fill("git comm");
  await page.keyboard.press("Tab");
  await expect(input).toHaveValue("git commit ");
  // 補完するものが無ければ、次のボタンへ進める
  await page.keyboard.press("Tab");
  await expect(input).not.toBeFocused();
});

test("コンフリクトを、ボタンで直してマージを仕上げる", async ({ page }) => {
  await page.goto("/git/workflow/branch");
  const { log, input } = terminal(page, 1);
  const run = async (line: string) => {
    await input.fill(line);
    await input.press("Enter");
  };
  await run("git merge feature/title");
  await expect(log).toContainText("CONFLICT (content)");
  await page.getByRole("button", { name: "両方の行を残す" }).click();
  await run("git add hello.txt");
  await run("git commit");
  await expect(log).toContainText("Merge branch 'feature/title'");
  await expect(
    page.getByRole("img", { name: "達成", exact: true }),
  ).toHaveCount(4);
});

test("360px幅で、横にはみ出さない", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const path of [
    "/git",
    "/git/environment/git",
    "/git/github/first-repo",
    "/git/workflow/commit",
    "/git/workflow/push-pull",
    "/git/workflow/history",
    "/git/workflow/branch",
    "/git/react/modify",
  ]) {
    await page.goto(path);
    const { log, input } = terminal(page);
    await input.fill("git status");
    await input.press("Enter");
    await expect(log).toContainText("git status");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
