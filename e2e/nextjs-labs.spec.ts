import { expect, test, type Locator, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// ============================================================
// Next.jsの、模擬環境ではない自作の枠（時間の帯・setup・styling・deploy）
// 計算は、それぞれのフォルダの単体テストが見る。ここでは、画面から操作してミッションに印が付くこと、
// 幅360pxで横にはみ出さないこと、操作のあともaxeの重大な違反が無いことを見る。
// ============================================================

const radio = (group: RegExp | string, label: string) => async (box: Locator) => {
  await box.getByRole("group", { name: group }).getByRole("radio", { name: label, exact: true }).check();
};
const press = (name: string) => async (box: Locator) => {
  await box.getByRole("button", { name, exact: true }).click();
};
const openFile = (name: RegExp) => async (box: Locator) => {
  await box.getByRole("navigation", { name: "ファイル" }).getByRole("button", { name }).first().click();
};
const next = (times: number) => async (box: Locator) => {
  for (let i = 0; i < times; i++) await press("次の変化")(box);
};

interface Lab {
  path: string;
  title: string;
  /** 1つのミッションにつき、1まとまりの操作 */
  missions: ((box: Locator) => Promise<void>)[][];
}

const LABS: Lab[] = [
  {
    path: "/react/nextjs-basics/what-is-nextjs",
    title: "同じページを、3つの作り方で比べる",
    // 0.7秒まで進めると、作り方を切り替えても同じ時刻のまま比べられる
    missions: [[next(2)], [radio("作り方", "開かれるたびにサーバーで作る（SSR）")], [radio("作り方", "前もって作っておく（SSG）")]],
  },
  {
    path: "/react/nextjs-basics/project-setup",
    title: "質問に答えて、できるファイルを見る",
    missions: [
      [openFile(/^layout\.tsx/)],
      [radio(/^src/, "Yes")],
      [radio(/^Tailwind/, "No"), openFile(/^page\.module\.css/)],
      [radio(/^TypeScript/, "No"), openFile(/^jsconfig\.json/)],
    ],
  },
  {
    path: "/react/nextjs-css/css-modules-sc",
    title: "どの書き方なら、最初の画面から色が付くか",
    missions: [
      [radio("書き方", "styled-components"), radio("書く場所", '"use client"の部品')],
      [(box) => box.getByRole("checkbox").check()],
      [radio("書き方", "Emotion"), radio("書く場所", "サーバーの部品")],
    ],
  },
  {
    path: "/react/deploy/vercel",
    title: "プレビューと本番の分かれ方",
    missions: [
      [press("ブランチへpushする")],
      [press("mainへマージする")],
      [
        async (box) => {
          await box.getByLabel("本番の値").selectOption({ index: 1 });
          await expect(box.getByRole("status").filter({ hasText: "作ったときの値のまま" })).toBeVisible();
          await expect(box.getByRole("region", { name: "本番の画面" })).not.toContainText("api-new");
        },
        press("本番を再デプロイする"),
      ],
      [press("前のデプロイに戻す")],
    ],
  },
];

async function openLab(page: Page, { path, title }: Lab): Promise<Locator> {
  await page.goto(path);
  const box = page.locator("section").filter({ has: page.getByRole("heading", { name: title, exact: true }) }).last();
  await box.scrollIntoViewIfNeeded();
  await expect(box.getByRole("img", { name: "未達成" }).first()).toBeVisible();
  return box;
}

for (const lab of LABS)
  test(`${lab.title}: 操作するとミッションに印が付く`, async ({ page }) => {
    const box = await openLab(page, lab);
    const marks = box.getByRole("img", { name: "達成", exact: true });
    await expect(marks).toHaveCount(0);
    for (const [i, actions] of lab.missions.entries()) {
      for (const action of actions) await action(box);
      await expect(marks).toHaveCount(i + 1);
    }
    await expect(box.getByText(`${lab.missions.length}つとも達成`)).toBeVisible();
  });

test("幅390pxでキーボードで進んでも、いまの操作が下に留めた知らせに隠れない", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  for (const lab of LABS.filter(({ path }) => /project-setup|vercel/.test(path))) {
    const box = await openLab(page, lab);
    const controls = box.locator("fieldset").locator("input:checked, select, button");
    await controls.first().focus();
    for (let i = 1; i < (await controls.count()); i++) {
      await page.keyboard.press("Tab");
      await expect(controls.nth(i)).toBeFocused();
      const isSeen = await controls.nth(i).evaluate((element) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        const front = document.elementFromPoint(left + width / 2, top + height / 2);
        return front !== null && element.contains(front);
      });
      expect(isSeen, `${lab.title} ${i}`).toBe(true);
    }
  }
});

for (const theme of ["light", "dark", "dark-soft"])
  test(`幅360pxで横にはみ出さず、操作のあともaxeの重大な違反が無い（${theme}）`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: 360, height: 800 });
    await page.addInitScript((mode) => localStorage.setItem("theme-mode", mode), theme);
    for (const lab of LABS) {
      const box = await openLab(page, lab);
      for (const action of lab.missions.flat()) await action(box);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), lab.title).toBeLessThanOrEqual(360);
      // 同じページにある模擬環境は、nextjs.spec.tsが見る
      await box.evaluate((element) => element.setAttribute("data-checked-lab", ""));
      const { violations } = await new AxeBuilder({ page })
        .include("[data-checked-lab]")
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(violations.filter(({ impact }) => impact === "critical" || impact === "serious").map(({ id, nodes }) => [id, nodes[0].html]), lab.title).toEqual([]);
    }
  });
