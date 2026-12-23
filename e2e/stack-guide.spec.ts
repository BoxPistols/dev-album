import { test, expect } from "@playwright/test";
import { toSlug } from "../client/src/hooks/useAutoHeadingIds";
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
    const { right, width } = await section.evaluate((el) => ({
      right: Math.max(
        ...[...el.querySelectorAll("h2, h3, li, figure, summary")].map(
          (child) => child.getBoundingClientRect().right,
        ),
      ),
      width: innerWidth,
    }));
    expect(right).toBeLessThanOrEqual(width);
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

test("検索の結果から、使い分けの見出しへ移る", async ({ page }) => {
  await page.goto(`/react#${toSlug("なぜReactなのか")}`);
  await expect(
    page.getByRole("heading", { name: "なぜReactなのか" }),
  ).toBeInViewport();
});
