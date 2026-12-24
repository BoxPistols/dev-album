import { describe, expect, it } from "vitest";
import { drawingOf, type Box } from "./drawing";
import { FILES, FIRST_LAYOUT, importsOf, PLACES, type FileId, type Layout } from "./model";

const TIDY: Layout = { ...FIRST_LAYOUT, Button: "shared", formatPrice: "shared" };
const EVERY_IMPORT = [...importsOf("direct"), ...importsOf("via-app").slice(-1)];

/** 1つの線分や曲線を分ける数 */
const STEPS = 12;

/** pathのdを、細かい点の並びにする */
function pointsOf(path: string): [number, number][] {
  const points: [number, number][] = [];
  for (const [, command, rest] of path.matchAll(/([MLQC])([^MLQC]*)/g)) {
    const n = rest.trim().split(/\s+/).map(Number);
    const stops = points.length > 0 ? [points[points.length - 1]] : [];
    for (let i = 0; i < n.length; i += 2) stops.push([n[i], n[i + 1]]);
    for (let step = 0; step <= STEPS; step++) {
      // ド・カステリョの分割で、直線・2次・3次の曲線をまとめて扱う
      let row = command === "M" ? [stops[0]] : stops;
      while (row.length > 1)
        row = row.slice(1).map(([x, y], i) => [row[i][0] + ((x - row[i][0]) * step) / STEPS, row[i][1] + ((y - row[i][1]) * step) / STEPS]);
      points.push(row[0]);
    }
  }
  return points;
}

const isInside = ([x, y]: [number, number], box: Box) =>
  x > box.x + 0.1 && x < box.x + box.width - 0.1 && y > box.y + 0.5 && y < box.y + box.height - 0.5;

/** 線が通ってしまう、関係の無いファイル */
const crossed = (points: [number, number][], files: Record<FileId, Box>) =>
  FILES.filter(({ id }) => points.some((point) => isInside(point, files[id])));

/** はじめの置き方と、片付けた置き方から、2つまでのファイルを移した置き方 */
const LAYOUTS = [FIRST_LAYOUT, TIDY].flatMap((base) =>
  FILES.flatMap(({ id: a }) =>
    PLACES.flatMap(({ id: placeA }) =>
      FILES.flatMap(({ id: b }) => PLACES.map(({ id: placeB }): Layout => ({ ...base, [a]: placeA, [b]: placeB }))),
    ),
  ),
);

describe("置き場所の図", () => {
  it("すべてのファイルに位置があり、ふつうの置き換えでは高さが変わらない", () => {
    const { files, height } = drawingOf(FIRST_LAYOUT, importsOf("none"));
    expect(Object.keys(files).sort()).toEqual(FILES.map(({ id }) => id).sort());
    expect(drawingOf(TIDY, importsOf("none")).height).toBe(height);
    expect(drawingOf({ ...TIDY, CartSummary: "shared" }, importsOf("none")).height).toBe(height);
  });

  it("どの置き方でも、線は読み込みに関係の無いファイルの上を通らず、図からはみ出さない", () => {
    const wrong = new Set<string>();
    for (const layout of LAYOUTS) {
      const { files, lines, height } = drawingOf(layout, EVERY_IMPORT);
      for (const line of lines) {
        const points = pointsOf(line.path);
        crossed(points, files).forEach(({ id }) => wrong.add(`${line.from}→${line.to}が${id}の上を通る`));
        if (points.some(([x, y]) => !(x >= 0 && x <= 100 && y >= 0 && y <= height))) wrong.add(`${line.from}→${line.to}が図の外へ出る`);
        const [x, y] = points[points.length - 1];
        if (Math.abs(x - line.head.x) > 0.01 || Math.abs(y - line.head.y) > 0.01) wrong.add(`${line.from}→${line.to}の矢印がずれている`);
      }
    }
    expect([...wrong]).toEqual([]);
  });

  it("違反の線を、ほかの線より後ろに並べる（上に重ねて描く）", () => {
    const { lines } = drawingOf(FIRST_LAYOUT, importsOf("none"));
    expect(lines.map(({ isWrong }) => isWrong)).toEqual([...Array(5).fill(false), ...Array(4).fill(true)]);
  });
});
