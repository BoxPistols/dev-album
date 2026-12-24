import { expect, test, type FrameLocator, type Locator, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { API_POST, API_RETRY, API_STATES } from "../client/src/features/react-lab/samples/api";
import { KEEP_OLD_NAME, LIFT_STATE } from "../client/src/features/react-lab/samples/architecture";
import { BUTTON_API, TOKENS_SPREAD } from "../client/src/features/react-lab/samples/design-system";
import {
  PORTFOLIO_CONTACT,
  PORTFOLIO_DETAIL,
  PORTFOLIO_FILTER,
  PORTFOLIO_HOME,
  PORTFOLIO_LAYOUT,
  PORTFOLIO_PROFILE,
} from "../client/src/features/react-lab/samples/portfolio";
import { ROUTING_LINK, ROUTING_NESTED, ROUTING_PARAMS, ROUTING_ROUTES } from "../client/src/features/react-lab/samples/routing";
import type { ReactSample, Step } from "../client/src/features/react-lab/types";

// ============================================================
// Vite＋Reactの練習の枠（features/react-lab）と、アーキテクチャの図・リリースの机。
// 見本の判定はsamples.test.tsがjsdomで検査する。ここでは本物のブラウザで、
// 「答えを見る」を押して操作すると、ミッションに印が付くところまで見る。
// ============================================================

const PRACTICE = "/react/practice-app";
const ARCHITECTURE = "/react/architecture";

const PAGES: { path: string; samples: ReactSample[] }[] = [
  { path: `${PRACTICE}/routing`, samples: [ROUTING_ROUTES, ROUTING_LINK, ROUTING_PARAMS, ROUTING_NESTED] },
  { path: `${PRACTICE}/api`, samples: [API_STATES, API_RETRY, API_POST] },
  { path: `${PRACTICE}/portfolio`, samples: [PORTFOLIO_PROFILE, PORTFOLIO_LAYOUT] },
  { path: `${PRACTICE}/portfolio-sections`, samples: [PORTFOLIO_HOME, PORTFOLIO_FILTER] },
  { path: `${PRACTICE}/portfolio-finish`, samples: [PORTFOLIO_DETAIL, PORTFOLIO_CONTACT] },
  { path: `${ARCHITECTURE}/overview`, samples: [LIFT_STATE] },
  { path: `${ARCHITECTURE}/design-system`, samples: [TOKENS_SPREAD, BUTTON_API] },
  { path: `${ARCHITECTURE}/maintenance`, samples: [KEEP_OLD_NAME] },
];

interface Lab {
  box: Locator;
  frame: FrameLocator;
}

const boxOf = (page: Page, title: string) =>
  page.locator("section").filter({ has: page.getByRole("heading", { name: title, exact: true }) }).last();

async function openLab(page: Page, path: string, sample: ReactSample): Promise<Lab> {
  await page.goto(path);
  return labOf(page, sample);
}

/** 開いているページの中の枠。近づくと読み込まれる */
async function labOf(page: Page, { title }: ReactSample): Promise<Lab> {
  const box = boxOf(page, title);
  await box.scrollIntoViewIfNeeded();
  await expect(box.getByRole("button", { name: "はじめから" })).toBeVisible({ timeout: 20_000 });
  return { box, frame: box.frameLocator('iframe[title^="画面"]') };
}

const editor = (box: Locator) => box.getByRole("textbox", { name: /のコード$/ });

/** 同じ名前のファイルがあるので、編集欄の題が合うまで順に開く */
async function openFile(box: Locator, path: string): Promise<void> {
  const name = (path.split("/").at(-1) ?? path).replace(/\W/g, "\\$&");
  for (const button of await box.getByRole("navigation", { name: "ファイル" }).getByRole("button", { name: new RegExp(`^${name}`) }).all()) {
    await button.click();
    if (await box.getByRole("textbox", { name: `${path}のコード` }).isVisible()) return;
  }
  throw new Error(`${path}を開けません`);
}

/** 見本に書いてある操作を、画面から行う */
async function perform({ box, frame }: Lab, step: Step, sample: ReactSample): Promise<void> {
  const page = box.page();
  if ("go" in step) {
    await box.getByLabel(/^URL/).fill(step.go);
    await page.keyboard.press("Enter");
  } else if ("click" in step) await frame.locator("a, button, label").filter({ hasText: step.click }).first().click();
  else if ("fill" in step) await frame.getByLabel(step.fill).fill(step.value);
  else if ("reload" in step) await box.getByRole("button", { name: "再読み込み" }).click();
  else if ("back" in step) await box.getByRole("button", { name: "前の画面へ戻る" }).click();
  else if ("forward" in step) await box.getByRole("button", { name: "次の画面へ進む" }).click();
  else if ("mode" in step) {
    const mode = sample.apis?.find(({ url }) => url === step.api)?.modes.find(({ id }) => id === step.mode);
    await box.getByRole("region", { name: "APIの返事" }).getByRole("button", { name: mode?.label, exact: true }).click();
  } else if ("wait" in step) await page.waitForTimeout(step.wait);
  else
    for (const [path, code] of Object.entries(step.edit)) {
      await openFile(box, path);
      await editor(box).fill(code);
    }
  // 手が止まってから動き、画面が落ち着くまで待つ
  await page.waitForTimeout(700);
}

for (const { path, samples } of PAGES)
  test.describe(`Reactの練習の枠: ${path}`, () => {
    for (const sample of samples)
      test(`${sample.title}: 答えのコードで、すべてのミッションに印が付く`, async ({ page }) => {
        test.slow();
        const lab = await openLab(page, path, sample);
        const mark = (i: number) => lab.box.locator("ol").first().getByRole("listitem").nth(i).getByRole("img");
        const run = async (onStart: boolean) => {
          await expect(lab.frame.locator("body")).not.toBeEmpty();
          await page.waitForTimeout(700);
          for (const [i, mission] of sample.missions.entries()) {
            if ((mission.onStart ?? false) !== onStart) continue;
            for (const step of mission.steps) await perform(lab, step, sample);
            await expect(mark(i)).toHaveAccessibleName("達成");
          }
        };
        await run(true);
        await lab.box.getByRole("button", { name: "答えを見る" }).click();
        await run(false);
      });
  });

test("どのページにも、理解度チェックのクイズが画面に出ている", async ({ page }) => {
  test.slow();
  for (const { path } of PAGES) {
    await page.goto(path);
    await expect(page.getByText("理解度チェック").first(), path).toBeVisible();
  }
});

test("名前を書き換えると画面が変わり、次のページの枠にも引き継がれる", async ({ page }) => {
  const { box, frame } = await openLab(page, `${PRACTICE}/portfolio`, PORTFOLIO_PROFILE);
  const path = PORTFOLIO_PROFILE.shared?.[0] ?? "";
  await openFile(box, path);
  await expect(frame.locator("body")).toContainText("山田 太郎");
  await editor(box).fill((await editor(box).inputValue()).replaceAll("山田 太郎", "鈴木 一郎"));
  await expect(frame.locator("body")).toContainText("鈴木 一郎");
  await expect(frame.locator("body")).not.toContainText("山田 太郎");
  const next = await openLab(page, `${PRACTICE}/portfolio-sections`, PORTFOLIO_HOME);
  await openFile(next.box, path);
  await expect(editor(next.box)).toHaveValue(/鈴木 一郎/);
});

test("同じページの2つの枠で、書いた名前がすぐに伝わり、もう一方を操作しても消えない", async ({ page }) => {
  const first = await openLab(page, `${PRACTICE}/portfolio`, PORTFOLIO_PROFILE);
  await expect(first.frame.locator("body")).toContainText("山田 太郎");
  const second = await labOf(page, PORTFOLIO_LAYOUT);
  await expect(second.frame.locator("body")).toContainText("山田 太郎");
  const path = PORTFOLIO_PROFILE.shared?.[0] ?? "";
  const saved = () => page.evaluate((key) => localStorage.getItem(key), `react-lab-file:${path}`);

  await openFile(first.box, path);
  await editor(first.box).fill((await editor(first.box).inputValue()).replaceAll("山田 太郎", "鈴木 一郎"));
  await expect(second.frame.locator("body")).toContainText("鈴木 一郎");
  await second.frame.getByRole("button", { name: "メニュー" }).click();
  await second.box.getByRole("button", { name: "はじめから" }).click();
  await expect(second.frame.locator("body")).toContainText("鈴木 一郎");
  expect(await saved()).toContain("鈴木 一郎");

  await first.box.getByRole("button", { name: "はじめから" }).click();
  await expect(second.frame.locator("body")).toContainText("山田 太郎");
  await expect.poll(saved).toBeNull();
});

test("間違いは、ファイルと行番号で知らせ、直すと消える", async ({ page }) => {
  const { box, frame } = await openLab(page, `${PRACTICE}/routing`, ROUTING_ROUTES);
  await openFile(box, "src/App.tsx");
  await expect(frame.locator("body")).not.toBeEmpty();
  const before = await editor(box).inputValue();
  await editor(box).fill("export default function App() {\n  return <h1>題</h1\n}\n");
  await expect(box.getByText(/src\/App\.tsxの\d+行目/)).toBeVisible();
  await editor(box).fill(before);
  await expect(box.getByText(/src\/App\.tsxの\d+行目/)).toBeHidden();
});

test("置き場所の図は、キーボードだけで違反を0本にできる", async ({ page }) => {
  await page.goto(`${ARCHITECTURE}/overview`);
  const box = boxOf(page, "ファイルの置き場所と、importの向き");
  await expect(box.getByRole("status").filter({ hasText: "違反の線が4本あります" })).toBeVisible();
  const move = async (file: string, place: string) => {
    await box.getByRole("button", { name: new RegExp(`^${file}（`) }).focus();
    await page.keyboard.press("Enter");
    await box.getByRole("group", { name: `${file}の置き場所` }).getByRole("button", { name: place, exact: true }).focus();
    await page.keyboard.press("Space");
  };
  await move("Button", "shared");
  await expect(box.getByRole("status").filter({ hasText: "違反の線が1本あります" })).toBeVisible();
  await move("formatPrice", "shared");
  await expect(box.getByText("違反の線は0本です")).toBeVisible();
  await expect(box.getByRole("img", { name: "達成", exact: true })).toHaveCount(2);
  await move("CartSummary", "shared");
  await expect(box.getByText("sharedは、どの機能にも頼らない")).toBeVisible();
  await move("CartSummary", "features/cart");
  await box.getByRole("button", { name: "商品がカートを読み込む" }).click();
  await expect(box.getByText("機能どうしは、直接読み込まない")).toBeVisible();
  await box.getByRole("button", { name: "appでつなぐ" }).click();
  await expect(box.getByRole("img", { name: "達成", exact: true })).toHaveCount(4);
});

test("リリースの机は、選んだ変更で番号と変更履歴が変わる", async ({ page }) => {
  await page.goto(`${ARCHITECTURE}/maintenance`);
  const box = boxOf(page, "変更を選んで、次のバージョン番号を決める");
  const result = box.getByRole("status").filter({ hasText: "次のバージョン" });
  await box.getByRole("checkbox", { name: /^fix\(Button\)/ }).focus();
  await page.keyboard.press("Space");
  await expect(result).toContainText("1.4.2 → 1.4.3");
  await box.getByRole("checkbox", { name: /^feat\(Tooltip\)/ }).check();
  await expect(result).toContainText("1.4.2 → 1.5.0");
  await box.getByRole("checkbox", { name: /^feat\(Button\)/ }).check();
  await expect(result).toContainText("1.4.2 → 2.0.0");
  await expect(box.locator("pre")).toContainText("BREAKING CHANGES");
  await box.getByRole("button", { name: "古い名前も残す" }).click();
  await expect(result).toContainText("1.4.2 → 1.5.0");
  await expect(box.getByRole("img", { name: "達成", exact: true })).toHaveCount(4);
});

const LAYOUTS = [
  { path: `${PRACTICE}/routing`, title: ROUTING_ROUTES.title, hasFrame: true },
  { path: `${PRACTICE}/api`, title: API_STATES.title, hasFrame: true },
  { path: `${ARCHITECTURE}/overview`, title: "ファイルの置き場所と、importの向き" },
  { path: `${ARCHITECTURE}/maintenance`, title: "変更を選んで、次のバージョン番号を決める" },
];

for (const theme of ["light", "dark", "dark-soft"])
  test(`幅360pxで横にはみ出さず、axeの重大な違反が無い（${theme}）`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: 360, height: 800 });
    await page.addInitScript((mode) => localStorage.setItem("theme-mode", mode), theme);
    for (const { path, title, hasFrame } of LAYOUTS) {
      await page.goto(path);
      const box = boxOf(page, title);
      await box.scrollIntoViewIfNeeded();
      if (hasFrame) await expect(box.frameLocator('iframe[title^="画面"]').locator("body")).not.toBeEmpty({ timeout: 20_000 });
      else await expect(box.getByRole("status").first()).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      const { violations } = await new AxeBuilder({ page })
        .include("section.not-prose")
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(violations.filter(({ impact }) => impact === "critical" || impact === "serious").map(({ id, nodes }) => [id, nodes[0].html])).toEqual([]);
    }
  });
