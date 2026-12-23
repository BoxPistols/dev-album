import { test, expect } from "@playwright/test";
import { STACK_GUIDES } from "../client/src/features/stack-guide/guides";

// 各講座の1ページ目にある「技術の使い分け」。決まりはspecs/stack-guide.md
for (const [id, guide] of Object.entries(STACK_GUIDES)) {
  test(`/${id} に使い分けが出て、スマホの幅に収まる`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(`/${id}`);
    const section = page.getByRole("region", {
      name: `なぜ${guide.name}なのか`,
      exact: true,
    });
    await section.scrollIntoViewIfNeeded();
    await expect(section.getByText(guide.others[0].want)).toBeVisible();
    // 枠だけでなく、中の文字のはみ出しも見る。横に動かせる表などは除く
    const overflowing = await section.evaluate((el) =>
      [el, ...el.querySelectorAll("*")]
        .filter((child) => {
          const hasText = [...child.childNodes].some(
            (node) =>
              node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
          );
          if (!hasText || child.closest("svg")) return false;
          for (
            let e: Element | null = child;
            e && el.contains(e);
            e = e.parentElement
          )
            if (getComputedStyle(e).overflowX !== "visible") return false;
          return (
            child.getBoundingClientRect().right > innerWidth ||
            (child.clientWidth > 0 && child.scrollWidth > child.clientWidth + 1)
          );
        })
        .map((child) => `${child.tagName}: ${child.textContent?.slice(0, 40)}`),
    );
    expect(overflowing).toEqual([]);
  });
}

test("グラフの年を、キーボードとポインターで選べる", async ({ page }) => {
  await page.goto("/go");
  const chart = page.getByRole("figure", {
    name: /この1年の開発で使った人の割合/,
  });
  const year = chart.getByRole("slider", { name: "年" });
  const shown = chart.getByText(/^\d{4}年$/);
  await expect(shown).toHaveText("2026年");
  await expect(chart.locator("dl")).toContainText("16.5%");

  await year.focus();
  await page.keyboard.press("Home");
  await expect(shown).toHaveText("2017年");
  await expect(year).toHaveAttribute("aria-valuetext", "2017年、Go 4.2%");
  await expect(chart.locator("dl")).toContainText("4.2%");
  await expect(chart.locator("dl")).toContainText("項目なし");

  // グラフの右端に合わせると、最後の年に戻る
  const plot = chart.locator("svg").first();
  const box = (await plot.boundingBox())!;
  await page.mouse.move(box.x + box.width - 1, box.y + 40);
  await expect(shown).toHaveText("2026年");

  await chart.getByText("すべての年を表で見る").click();
  await expect(chart.getByRole("row", { name: /^2017/ })).toContainText("4.2%");
});

for (const heading of ["なぜReactなのか", "作りたいもので選ぶ"]) {
  test(`検索から「${heading}」へ移る（ページの読み込みが遅いとき）`, async ({
    page,
  }) => {
    await page.route("**/pages/react/Home.tsx*", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      await route.continue();
    });
    await page.goto("/go");
    await page.getByRole("textbox", { name: /検索/ }).first().fill(heading);
    await page
      .getByRole("link", { name: /^REACT / })
      .first()
      .click();
    const target = page.getByRole("heading", { name: heading, exact: true });
    // 画面の上端に来ていること。長いページなので、送られなければここまで上がらない
    await expect
      .poll(async () => (await target.boundingBox())?.y ?? Infinity)
      .toBeLessThan(150);
  });
}
