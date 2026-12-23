import { expect, type Frame, type Page } from "@playwright/test";

// 3Dのデモ（iframeの中で動く素のThree.js）を確かめるときの道具。
// GPUの無い環境では、デモが描いている間、ブラウザとの1往復に何秒もかかる。
// 枠を探すのは最初の1度だけにして、条件が満ちるのは枠の中で待つ

interface DemoRecord {
  /** 描いた枚数 */
  frames: number;
  /** シェーダーへ最後に渡した値。名前はGLSLのuniformの名前 */
  sent: Record<string, number[]>;
}
declare global {
  interface Window { demoRecord: DemoRecord }
}

/** 枠の中で待つ時間の上限。GPUの無い環境では、最初の1枚までに何十秒もかかる */
export const PATIENT = { timeout: 90_000 };

// ページの側のボタンやスライダーの表示は、3Dの側が何も受け取っていなくても変わる。
// 枠の中でシェーダーへ渡された値を記録して、時刻が進んだか、値が届いたかを確かめる
async function recordDemo(page: Page) {
  await page.addInitScript(() => {
    const record: DemoRecord = { frames: 0, sent: {} };
    window.demoRecord = record;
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

/** ページを開き、デモを画面の中に入れて（外にある間は描かない）、何枚か描けるまで待つ。題名を渡さなければ、最初のデモを開く */
export async function openDemo(page: Page, path: string, title?: string): Promise<Frame> {
  await recordDemo(page);
  await page.goto(path);
  // デモの枠は画面に近づくまで作られず、その間は課題のプレビューがページの最初の枠になる。
  // 取り違えないように、題名か「止める」ボタンのある行の、外側の箱の中から探す
  const inBar = title ? page.getByText(title, { exact: true }) : page.getByRole("button", { name: /^(止める|動かす)$/ });
  const box = inBar.first().locator("xpath=ancestor::div[2]");
  await box.scrollIntoViewIfNeeded();
  const iframe = box.locator("iframe");
  await expect(iframe).toBeVisible({ timeout: 30_000 });
  await iframe.scrollIntoViewIfNeeded();
  const frame = await (await iframe.elementHandle())?.contentFrame();
  if (!frame) throw new Error("デモの枠が見つからない");
  await frame.waitForFunction(() => window.demoRecord?.frames > 2, null, PATIENT);
  return frame;
}

export const sentTo = (demo: Frame, name: string) => demo.evaluate((key) => window.demoRecord.sent[key] ?? [], name);

/** シェーダーへ渡される値（先頭の成分）が、ある値を超えるまで待つ */
export const waitAbove = (demo: Frame, name: string, value: number) =>
  demo.waitForFunction(([key, least]) => window.demoRecord.sent[key]?.[0] > least, [name, value] as const, PATIENT);

/** 枠の中の処理が、あと何回か呼ばれるまで待つ。画面の外で描くのを休んでいる間も数える */
export async function framesPass(demo: Frame, count: number) {
  const from = await demo.evaluate(() => window.demoRecord.frames);
  await demo.waitForFunction((goal) => window.demoRecord.frames >= goal, from + count, PATIENT);
}

/** 場面の時刻が、今より進むまで待つ */
export async function timePasses(demo: Frame) {
  const [now = 0] = await sentTo(demo, "uTime");
  await waitAbove(demo, "uTime", now);
}

/** 何枚か描いた後も、場面の時刻が変わっていないか */
export const isStill = (demo: Frame) =>
  demo.evaluate(() => new Promise<boolean>((resolve) => {
    const record = window.demoRecord;
    const { frames, sent: { uTime: [time] } } = record;
    const look = () => {
      if (record.frames > frames + 3) resolve(record.sent.uTime[0] === time);
      else requestAnimationFrame(look);
    };
    look();
  }));

/** 枠の中の例外と、シェーダーの書き間違い。どちらも、型検査と単体テストでは分からない */
export function collectProblems(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (/THREE\.WebGLProgram|INVALID_/.test(message.text())) problems.push(message.text());
  });
  return problems;
}
