import { expect, test } from "@playwright/test";
import { collectProblems, openDemo, PATIENT, sentTo, timePasses, waitAbove } from "./demo";

const DATAVIZ = "/threejs/dataviz";

test("港の模型: クリックとキーで水深を読み、断面図を出せる", async ({ page }) => {
  const problems = collectProblems(page);
  const demo = await openDemo(page, `${DATAVIZ}/picking`);
  const canvas = demo.locator("canvas").first(), readout = demo.locator("#readout");
  const chart = demo.getByRole("img", { name: /^断面A→B/ });
  await expect(chart).toBeVisible();

  // 旗を動かすと、データの水深を読む
  const first = await readout.textContent();
  await canvas.focus();
  await page.keyboard.press("Shift+ArrowUp");
  await expect(readout).not.toHaveText(first ?? "", PATIENT);
  await expect(readout).toHaveText(/^東\d+m・北\d+m：(水深[\d.]+m|陸)$/);

  // Enterキーで始点と終点を決めると、断面図を出し直す
  await page.keyboard.press("Enter");
  await expect(readout).toHaveText(/^始点A：/, PATIENT);
  await expect(chart).toBeHidden();
  for (let i = 0; i < 4; i++) await page.keyboard.press("Shift+ArrowDown");
  await page.keyboard.press("Enter");
  await expect(readout).toHaveText(/^断面を表示/, PATIENT);
  await expect(chart).toBeVisible();

  await expect(demo.locator("#error")).toBeEmpty();
  expect(problems).toEqual([]);
});

test("区画の判定: 漁船が計測した日数を増やすと、使う値が切り替わる", async ({ page }) => {
  const problems = collectProblems(page);
  const demo = await openDemo(page, `${DATAVIZ}/workflow`);
  const verdict = demo.locator("#verdict"), days = page.getByRole("slider", { name: "漁船が計測した日数" });
  await days.press("Home");
  await expect(verdict).toContainText("測量船の値で判定", PATIENT);
  await days.press("End");
  await expect(verdict).toContainText("漁船の値で判定（90日分）", PATIENT);
  await expect(demo.locator("#error")).toBeEmpty();
  expect(problems).toEqual([]);
});

// 水中の2つは、海の編の部品（空・波・水）を借りている。海の側を直したときに、ここだけ動かなくなることがある
test("海に潜るデモ: エラーなく描け、濁りの値が届く", async ({ page }) => {
  const problems = collectProblems(page);
  const demo = await openDemo(page, `${DATAVIZ}/underwater`, "海に潜る：水中の光を1つずつ切り替える");
  await timePasses(demo);
  const [murk] = await sentTo(demo, "uMurk");
  await page.getByRole("slider", { name: "濁り" }).press("End");
  await waitAbove(demo, "uMurk", murk);
  await expect(demo.locator("#error")).toBeEmpty();
  expect(problems).toEqual([]);
});

test("魚の群れのデモ: エラーなく描け、時刻が進む", async ({ page }) => {
  const problems = collectProblems(page);
  const demo = await openDemo(page, `${DATAVIZ}/particles`, "海の中の魚の群れと、漂う粒");
  await timePasses(demo);
  await expect(demo.locator("#error")).toBeEmpty();
  expect(problems).toEqual([]);
});

test("ページの中で描く模型: 画面から外すと片付け、戻すと作り直す", async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto(`${DATAVIZ}/react`);
  const shown = page.getByRole("button", { name: "表示する", exact: true });
  const log = page.getByRole("log", { name: "作成・値の受け渡し・破棄の記録" });
  const line = (fromNewest: number) => log.getByRole("listitem").nth(fromNewest);
  // 作った直後に、いまの値を1回渡す
  const created = async () => {
    await expect(line(0)).toContainText("値を渡した", PATIENT);
    await expect(line(1)).toContainText("作成");
  };
  await shown.scrollIntoViewIfNeeded();
  await created();
  await shown.click();
  await expect(line(0)).toContainText("破棄", PATIENT);
  await shown.click();
  await created();
  expect(problems).toEqual([]);
});
