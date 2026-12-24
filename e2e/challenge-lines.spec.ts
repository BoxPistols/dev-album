import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// ============================================================
// コード問題の、書き換える行（specs/coding-challenge.md）
// 判定の中身はvitestが見る。ここでは、色を付けた文字と透明な入力欄が重なっていることと、
// 長いコードでも書き換える行から始まることを、本物のブラウザで見る
// ============================================================

const PAGE = "/threejs/ocean/voyage";
const TITLE = "箱を波に浮かべる";

// 見るのはエディタだけなので、3Dは描かない（3Dはe2e/webglが見る）。GPUの無い環境ではCPUで描くので、
// 問題の位置まで送るだけで10秒ほどかかり、30秒の上限を超えることがある
test.beforeEach(({ page }) =>
  page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      options?: unknown,
    ) {
      return type.startsWith("webgl")
        ? null
        : original.call(this, type, options);
    } as typeof original;
  }),
);

for (const width of [1280, 360])
  test(`幅${width}px: 書き換える行が最初から見え、済んでいない行だけが示される`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(PAGE);
    const box = page
      .locator("div.rounded-xl.border-2")
      .filter({ hasText: TITLE });
    const editor = box.getByRole("textbox");
    await editor.waitFor({ timeout: 20_000 });
    const pane = editor.locator("xpath=../..");
    const line = (number: number) => pane.locator(`[data-line="${number}"]`);

    // 30行のコードの27・28行目が、スクロールしなくても枠の中にある
    await box.scrollIntoViewIfNeeded();
    for (const number of [27, 28]) {
      await expect(line(number)).toHaveAttribute("data-mark", "todo");
      const [row, frame] = [
        await line(number).boundingBox(),
        await pane.boundingBox(),
      ];
      expect(row!.y).toBeGreaterThanOrEqual(frame!.y);
      expect(row!.y + row!.height).toBeLessThanOrEqual(
        frame!.y + frame!.height,
      );
    }

    // 折り返しの位置が、文字の層と入力欄でそろっている（ずれると、違う文字を消すことになる）
    const gaps = await editor.evaluate((textarea: HTMLTextAreaElement) => {
      const probe = textarea.cloneNode() as HTMLTextAreaElement;
      probe.style.cssText += `;position:absolute;visibility:hidden;height:0;padding-top:0;padding-bottom:0;width:${textarea.clientWidth}px`;
      textarea.after(probe);
      const rows = textarea.value.split("\n");
      const heights = Array.from(
        textarea.parentElement!.querySelectorAll("[data-line]"),
        (row, i) => {
          probe.value = rows[i];
          return Math.abs(
            probe.scrollHeight - row.getBoundingClientRect().height,
          );
        },
      );
      probe.remove();
      return heights.filter((gap) => gap > 2);
    });
    expect(gaps).toEqual([]);
    expect(
      await pane.evaluate(
        ({ scrollWidth, clientWidth }) => scrollWidth - clientWidth,
      ),
    ).toBe(0);

    await box.getByRole("button", { name: /^27行目へ移動/ }).click();
    await page.keyboard.type("(left + right) / 2");
    await expect(line(27)).toHaveAttribute("data-mark", "edited");
    await box.getByRole("button", { name: "チェックする" }).click();
    await expect(line(27)).toHaveAttribute("data-mark", "ok");
    await expect(box.getByRole("status")).toContainText(
      "2行のうち1行が合っています",
    );
    await box
      .getByRole("status")
      .getByRole("button", { name: /^28行目/ })
      .click();
    await page.keyboard.type("right - left");
    await box.getByRole("button", { name: "チェックする" }).click();
    await expect(box.getByRole("status")).toHaveText("正解");
    await expect(box.getByText("解答済み")).toBeVisible();

    await box.getByRole("button", { name: "全体を表示" }).click();
    // 中のスクロールが無くなり、最後の行まで出る
    expect(
      await pane.evaluate(
        ({ scrollHeight, clientHeight }) => scrollHeight - clientHeight,
      ),
    ).toBeLessThanOrEqual(1);
    const { violations } = await new AxeBuilder({ page })
      .include("div.rounded-xl.border-2")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes[0].html])).toEqual([]);
  });
