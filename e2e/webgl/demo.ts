import { expect, type Page } from "@playwright/test";

// 3Dのデモ（iframeの中で動く素のThree.js）を確かめるときの道具。
// デモの枠は画面に近づくまで作られず、その間は課題のプレビューがページの最初の枠になる。
// 取り違えないように、「止める」ボタンと同じ箱の中から枠を探す
const demoBox = (page: Page) =>
  page.getByRole("button", { name: /^(止める|動かす)$/ }).first().locator("xpath=ancestor::div[2]");
export const demoFrame = (page: Page) => demoBox(page).frameLocator("iframe");
export const demoCanvas = (page: Page) => demoFrame(page).locator("canvas").first();

interface DemoRecord {
  /** 描いた枚数 */
  frames: number;
  /** シェーダーへ最後に渡した値。名前はGLSLのuniformの名前 */
  sent: Record<string, number[]>;
}

// ページの側のボタンやスライダーの表示は、3Dの側が何も受け取っていなくても変わる。
// 枠の中でシェーダーへ渡された値を記録して、時刻が進んだか、値が届いたかを確かめる
export async function recordDemo(page: Page) {
  await page.addInitScript(() => {
    const record: DemoRecord = { frames: 0, sent: {} };
    Object.assign(window, { demoRecord: record });
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => request((ms) => { callback(ms); record.frames += 1; });

    const names = new WeakMap<WebGLUniformLocation, string>();
    const remember = (at: WebGLUniformLocation | null, values: number[]) => {
      const name = at && names.get(at);
      if (name) record.sent[name] = values;
    };
    const gl = WebGL2RenderingContext.prototype;
    const { getUniformLocation, uniform1f, uniform3f } = gl;
    gl.getUniformLocation = function (program, name) {
      const at = getUniformLocation.call(this, program, name);
      if (at) names.set(at, name);
      return at;
    };
    gl.uniform1f = function (at, x) { remember(at, [x]); uniform1f.call(this, at, x); };
    gl.uniform3f = function (at, x, y, z) { remember(at, [x, y, z]); uniform3f.call(this, at, x, y, z); };
  });
}
export const readDemo = (page: Page) => demoCanvas(page).evaluate(() => (window as unknown as { demoRecord: DemoRecord }).demoRecord);
export const timeOf = async (page: Page) => (await readDemo(page)).sent.uTime?.[0] ?? 0;

/** デモを画面の中に入れて、描く場所ができるまで待つ */
export async function showDemo(page: Page) {
  await demoBox(page).scrollIntoViewIfNeeded();
  await expect(demoCanvas(page)).toBeVisible({ timeout: 30_000 });
  await demoCanvas(page).scrollIntoViewIfNeeded();
}

/** デモを画面の中に入れて（外にある間は描かない）、場面の時刻が進むまで待つ */
export async function startDemo(page: Page) {
  await showDemo(page);
  await expect.poll(() => timeOf(page), { timeout: 60_000 }).toBeGreaterThan(0);
  const started = await timeOf(page);
  await expect.poll(() => timeOf(page), { timeout: 30_000 }).toBeGreaterThan(started);
}

/** 何枚か描いた後も、場面の時刻が変わっていないか */
export async function isStill(page: Page) {
  const before = await readDemo(page);
  await expect.poll(async () => (await readDemo(page)).frames, { timeout: 30_000 }).toBeGreaterThan(before.frames + 3);
  return (await timeOf(page)) === before.sent.uTime[0];
}

/** 枠の中の例外と、シェーダーの書き間違い。どちらも、型検査と単体テストでは分からない */
export function collectProblems(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (/THREE\.WebGLProgram|INVALID_/.test(message.text())) problems.push(message.text());
  });
  return problems;
}
