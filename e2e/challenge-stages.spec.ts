import { expect, test, type FrameLocator, type Page } from "@playwright/test";

// ============================================================
// 関数だけ・CSSだけを書く問題に足した画面（data/reactStages.ts）
// 答えを書くと、結果の枠で実際に操作できるところまで見る。組み立ての成否はreactStages.test.tsxが見る
// ============================================================

/** 問題の答えを欄に写し、「チェックする」が正解になるのを待って、結果の枠を返す */
async function solve(page: Page, path: string, title: string): Promise<FrameLocator> {
  await page.goto(path);
  const challenge = page.locator("div.rounded-xl.border-2").filter({ hasText: title });
  await expect(challenge).toHaveCount(1, { timeout: 15_000 });
  const showAnswer = challenge.getByRole("button", { name: /模範解答|答えを見る|解答/ });
  await showAnswer.first().click();
  const answer = await challenge.locator("pre").last().innerText();
  await challenge.locator("textarea").fill(answer);
  await challenge.getByRole("button", { name: "チェックする" }).click();
  await expect(challenge.getByRole("status")).toContainText("正解", { timeout: 10_000 });
  return challenge.frameLocator("iframe");
}

test.describe("Reactのコード問題の、動く結果", () => {
  test("ToDo: 書いた関数で、追加・完了・削除ができる", async ({ page }) => {
    const frame = await solve(page, "/react/state-events/use-state", "の基本実装: 追加・削除・完了切替");
    for (const text of ["牛乳を買う", "本を返す"]) {
      await frame.getByLabel("やること").fill(text);
      await frame.getByRole("button", { name: "追加" }).click();
    }
    await expect(frame.getByRole("listitem")).toHaveCount(2);
    await frame.getByLabel("牛乳を買う").check();
    await frame.getByRole("listitem").filter({ hasText: "本を返す" }).getByRole("button", { name: "削除" }).click();
    await expect(frame.getByRole("listitem")).toHaveCount(1);
    await expect(frame.getByLabel("牛乳を買う")).toBeChecked();
  });

  test("useActionState: 送信中の表示と、入力の誤りと、投稿の結果が出る", async ({ page }) => {
    const frame = await solve(page, "/react/react19/hooks", "でコメント投稿フォームを作成する");
    await frame.getByRole("button", { name: "投稿" }).click();
    await expect(frame.getByRole("button", { name: "送信中..." })).toBeDisabled();
    await expect(frame.getByText("コメントを入力してください")).toBeVisible();
    await frame.getByPlaceholder("コメントを入力...").fill("読みやすい");
    await frame.getByRole("button", { name: "投稿" }).click();
    await expect(frame.getByRole("listitem")).toHaveText(["読みやすい"]);
  });

  test("CSS: 狭い画面ではカード、広い画面では表になる", async ({ page }) => {
    const frame = await solve(page, "/react/accessibility/table-design", "レスポンシブテーブルのカード化");
    const row = (title: string) => frame.frameLocator(`iframe[title="${title}"]`).locator("tbody tr").first();
    await expect(row("幅340pxの画面")).toHaveCSS("display", "block");
    await expect(row("幅780pxの画面")).toHaveCSS("display", "table-row");
  });
});
