import { expect, test, type Page } from "@playwright/test";

const scrollY = (page: Page) => page.evaluate(() => window.scrollY);
const scrollTo = (page: Page, y: number) =>
  page.evaluate((top) => window.scrollTo(0, top), y);

test("一度開いたページへ移ると一番上から出て、「戻る」では元の位置に戻る", async ({
  page,
}) => {
  await page.goto("/rust/ownership/move");
  await page.getByRole("link", { name: /NEXT STEP/ }).click();
  await expect(page).toHaveURL(/\/rust\/ownership\/borrow$/);

  // ページの下のリンク
  await page.getByRole("link", { name: /PREVIOUS/ }).click();
  await expect(page).toHaveURL(/\/rust\/ownership\/move$/);
  await expect.poll(() => scrollY(page)).toBe(0);

  // キーボード
  await scrollTo(page, 1500);
  await page.keyboard.press("Control+ArrowRight");
  await expect(page).toHaveURL(/\/rust\/ownership\/borrow$/);
  await expect.poll(() => scrollY(page)).toBe(0);

  await page.goBack();
  await expect(page).toHaveURL(/\/rust\/ownership\/move$/);
  await expect.poll(() => scrollY(page)).toBe(1500);
});
