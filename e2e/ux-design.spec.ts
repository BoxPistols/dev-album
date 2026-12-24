import { test, expect, type Page } from "@playwright/test";

// ============================================================
// UXデザインの「このページで試す」見本
// 計算と部品ごとの動きは単体テストで確かめる。ここでは、2つの見本のつながりと、
// 時間で変わる画面を、スマホの幅とキーボードの操作で確かめる。
// ============================================================

test.use({ viewport: { width: 390, height: 844 } });

const lab = (page: Page, title: string) =>
  page
    .locator("section")
    .filter({ has: page.getByRole("heading", { level: 3, name: title }) })
    .last();

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test("UX: キーボードだけでカードを分け、その箱で目的のページを探す", async ({
  page,
}) => {
  await page.goto("/ux-design/ia-wireframe/information-architecture");
  const sort = lab(page, "8枚のカードを、3つの箱に分ける");
  const box = sort.getByRole("button", { name: "来る前に", exact: true });
  await box.focus();
  // 1枚入れると次のカードが選ばれるので、同じボタンを続けて押せる
  for (let i = 0; i < 8; i++) await page.keyboard.press("Enter");
  await expect(sort.getByText("まだ分けていないカード（0枚）")).toBeVisible();
  await expect(box).toBeFocused();

  const tree = lab(page, "名前だけを頼りに、目的のページを探す");
  await tree.getByRole("button", { name: "自分が分けた箱" }).press("Enter");
  const first = tree.getByRole("button", { name: "来る前に", exact: true });
  await first.focus();
  for (const item of ["入園料", "ベビーカーの貸し出し", "今日のえさやり"]) {
    // 正しい項目を選ぶと一覧が閉じ、最初の箱へ焦点が戻る
    await expect(first).toBeFocused();
    await page.keyboard.press("Enter");
    await tree.getByRole("button", { name: item }).press("Enter");
  }
  await expect(tree.getByText("3つの課題が終わりました")).toBeVisible();
  expect(await overflow(page)).toBe(0);
});

test("UX: 反応を待つあいだにクリアしても、送信した人数で受け付ける", async ({
  page,
}) => {
  await page.goto("/ux-design/evaluation/usability-testing");
  const booking = lab(page, "参加者になって予約し、つまずきを記録する");
  await booking.getByLabel("希望日").fill("2027/01/09");
  await booking.getByLabel("人数", { exact: true }).selectOption("2");
  await booking.getByRole("button", { name: "送信" }).click();
  await booking.getByRole("button", { name: "クリア" }).click();

  // 結果に変わるとボタンが消えるので、焦点は結果の1行目へ移る
  await expect(booking.getByText("予約を受け付けました")).toBeVisible();
  await expect(
    booking.getByRole("listitem").filter({ hasText: "受付番号" }),
  ).toHaveText(/1月9日（土）\s*2人/);
  expect(await overflow(page)).toBe(0);
});
