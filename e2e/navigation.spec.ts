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

test("図をあとから描くページでも、「戻る」で元の位置に戻る", async ({
  page,
}) => {
  // Webフォントが届く前に描いた図は、覚えずに描き直す。届く順番で結果が変わらないように止める
  await page.route("https://fonts.googleapis.com/**", (route) => route.abort());
  const diagrams = page.locator(".mermaid-svg svg");
  // Mermaidの読み込みは、遅いマシンでは既定の5秒を超える
  const drawn = async () => {
    await expect(diagrams.first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("図を描画中…")).toHaveCount(0, {
      timeout: 15_000,
    });
  };

  await page.goto("/infra/aws/iam-account");
  await drawn();
  // 図より下を読んでいるときに、上の図が伸びるとずれる
  await diagrams.last().evaluate((el) => {
    window.scrollBy(0, el.getBoundingClientRect().bottom);
  });
  const reading = await scrollY(page);
  await page.keyboard.press("Control+ArrowRight");
  // 次のページが出るまでは、前のページが隠れて残っている。出てから戻らないと、図は描き直されない
  await expect(
    page.getByRole("heading", { level: 1, name: /^ネットワークと\s?VPC$/ }),
  ).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\/infra\/aws\/iam-account$/);
  await drawn();
  await expect.poll(() => scrollY(page)).toBe(reading);
});

test("今いるページの見出しを検索から選ぶと、その見出しに着く。すぐに「戻る」を押しても、元の位置に戻る", async ({
  page,
}) => {
  const path = "/react/react-basics/components";
  await page.goto(path);
  const heading = page.getByRole("heading", {
    name: "関数コンポーネント",
    exact: true,
  });
  await expect(heading).toBeVisible({ timeout: 15_000 });
  await scrollTo(page, 6000);
  await expect(heading).not.toBeInViewport();

  const search = page.getByPlaceholder("全マニュアルを検索...");
  const result = page.locator(`a[href="${path}#関数コンポーネント"]`);
  await search.fill("関数コンポーネント");
  await result.click();
  await expect(heading).toBeInViewport();
  await page.goBack();
  await expect.poll(() => scrollY(page)).toBe(6000);

  // 見出しへ送る前と、送った直後に戻る。戻ったあとで動かないことを、間を空けて見る
  for (const wait of [0, 300]) {
    await search.fill("関数コンポーネント");
    await result.click();
    await page.waitForTimeout(wait);
    await page.goBack();
    await page.waitForTimeout(1_800);
    expect(await scrollY(page), `${wait}ms後に戻る`).toBe(6000);
  }
});

test("見出しに無い語を検索から選ぶと、その語が載っている所に着く", async ({
  page,
}) => {
  const path = "/react/react-basics/components";
  await page.goto("/go");
  await page.getByPlaceholder("全マニュアルを検索...").fill("コンポジション");
  await page.locator(`a[href="${path}#コンポジション"]`).click();
  const target = page.locator("main .search-highlight");
  await expect(target).toContainText("コンポジション");
  await expect(target).toBeInViewport();
});
