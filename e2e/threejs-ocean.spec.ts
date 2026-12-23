import { expect, test, type Frame, type Page } from "@playwright/test";

const DEMO = 'iframe[title^="プレビュー"]';
const demoCanvas = (page: Page) => page.frameLocator(DEMO).first().locator("canvas");

interface DemoRecord {
  /** 描いた枚数 */
  frames: number;
  /** シェーダーへ最後に渡した値。名前はGLSLのuniformの名前 */
  sent: Record<string, number[]>;
}

// ページの側のボタンやスライダーの表示は、3Dの側が何も受け取っていなくても変わる。
// 枠の中でシェーダーへ渡された値を記録して、時刻が進んだか、値が届いたかを確かめる
async function recordDemo(page: Page) {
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

// GPUの無い環境では、枠の中へ尋ねるたびに、1枚描き終わるまで待たされる。
// locatorで尋ねると、枠を探すやり取りが毎回加わって、待つ回数が何倍にもなる。枠は1回だけ探して使い回す
async function findDemo(page: Page): Promise<Frame> {
  const frame = await (await page.locator(DEMO).first().elementHandle())?.contentFrame();
  if (!frame) throw new Error("3Dの枠が見つかりません");
  return frame;
}
const readDemo = (demo: Frame) => demo.evaluate(() => (window as unknown as { demoRecord: DemoRecord }).demoRecord);
const timeOf = async (demo: Frame) => (await readDemo(demo)).sent.uTime?.[0] ?? 0;

/** 何枚か描いた後も、波の時刻が変わっていないか */
async function isStill(demo: Frame) {
  const before = await readDemo(demo);
  await expect.poll(async () => (await readDemo(demo)).frames, { timeout: 30_000 }).toBeGreaterThan(before.frames + 3);
  return (await timeOf(demo)) === before.sent.uTime[0];
}

/** 枠の中の例外と、シェーダーの書き間違い。どちらも、型検査と単体テストでは分からない */
function collectProblems(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (/THREE\.WebGLProgram|INVALID_/.test(message.text())) problems.push(message.text());
  });
  return problems;
}

// voyageは部品をすべて使うので、このページを実際に描けば部品の全体を確かめられる
for (const slug of ["sky", "voyage"]) {
  test(`海のデモ（${slug}）: エラーなく描け、止める・値の変更・全画面が効く`, async ({ page }) => {
    test.setTimeout(120_000);   // GPUの無い環境では、1枚描くのに時間がかかる
    const problems = collectProblems(page);
    await recordDemo(page);
    await page.goto(`/threejs/ocean/${slug}`);
    await expect(demoCanvas(page)).toBeVisible({ timeout: 30_000 });
    await demoCanvas(page).scrollIntoViewIfNeeded();   // 画面の外にある間は描かない
    const demo = await findDemo(page);
    await expect.poll(() => timeOf(demo), { timeout: 60_000 }).toBeGreaterThan(0);
    const started = await timeOf(demo);
    await expect.poll(() => timeOf(demo), { timeout: 30_000 }).toBeGreaterThan(started);

    await page.getByRole("button", { name: "止める", exact: true }).click();
    await expect.poll(() => isStill(demo), { timeout: 30_000 }).toBe(true);

    // 止めている間も、値は届く
    const [cover] = (await readDemo(demo)).sent.uCover;
    await page.getByRole("slider", { name: "雲の量" }).press("ArrowRight");
    await expect.poll(async () => (await readDemo(demo)).sent.uCover[0], { timeout: 30_000 }).toBeGreaterThan(cover);

    const stopped = await timeOf(demo);
    await page.getByRole("button", { name: "動かす", exact: true }).click();
    await expect.poll(() => timeOf(demo), { timeout: 30_000 }).toBeGreaterThan(stopped);

    await page.getByRole("button", { name: "全画面", exact: true }).click();
    await expect.poll(() => page.evaluate(() => document.fullscreenElement?.tagName)).toBe("IFRAME");
    await expect(demoCanvas(page)).toBeFocused();   // そのまま矢印キーで見回せる
    await page.evaluate(() => document.exitFullscreen());

    await expect(page.frameLocator(DEMO).first().locator("#error")).toBeEmpty();
    expect(problems).toEqual([]);
  });
}

test("前半のデモ: クリックするまでは、3Dの上でホイールを回してもページが動く", async ({ page }) => {
  await page.goto("/threejs/ocean/gerstner");
  const canvas = demoCanvas(page);
  await expect(canvas).toBeVisible({ timeout: 15_000 });
  await canvas.hover();
  const before = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before);

  await canvas.click();
  const clicked = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 100);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(clicked);
});

test.describe("指での操作", () => {
  test.use({ hasTouch: true });

  test("前半のデモ: 2本の指を広げると近づき、狭めると離れる", async ({ page }) => {
    const problems = collectProblems(page);
    await recordDemo(page);
    await page.goto("/threejs/ocean/gerstner");
    const canvas = demoCanvas(page);
    await expect(canvas).toBeVisible({ timeout: 15_000 });
    await canvas.scrollIntoViewIfNeeded();
    const demo = await findDemo(page);
    const distance = async () => Math.hypot(...((await readDemo(demo)).sent.cameraPosition ?? [0]));
    await expect.poll(distance, { timeout: 15_000 }).toBeGreaterThan(0);

    const box = (await canvas.boundingBox())!;
    const devtools = await page.context().newCDPSession(page);
    const fingers = (gap: number) => [-1, 1].map((side, id) => ({
      id, x: box.x + box.width / 2 + side * gap, y: box.y + box.height / 2 + side * gap * 0.6,
    }));
    const pinch = async (gaps: number[]) => {
      await devtools.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: fingers(gaps[0]) });
      for (const gap of gaps.slice(1)) await devtools.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: fingers(gap) });
      await devtools.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };
    const first = await distance();
    await pinch([30, 40, 50, 60]);
    await expect.poll(distance).toBeLessThan(first * 0.8);
    const near = await distance();
    await pinch([60, 50, 40, 30]);
    await expect.poll(distance).toBeGreaterThan(near * 1.3);
    expect(problems).toEqual([]);
  });
});
