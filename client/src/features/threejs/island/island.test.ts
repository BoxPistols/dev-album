import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { exposureFor, sunColorAt, type Weather } from "./sky";
import { buildTerrain, grassSpots, groundAt, PLACES, shoreAt } from "./terrain";

// 「太陽の高さ」のスライダーで選べる範囲
const HEIGHTS = Array.from({ length: 59 }, (_, i) => -4 + i * 0.5);
const at = (sun: number): Weather => ({ sun, azimuth: 0, cover: 0.5, haze: 1 });

describe("空と日差し", () => {
  it("太陽が高いほど、露出を絞る", () => {
    const steps = HEIGHTS.map(exposureFor);
    steps.forEach((value, i) => {
      expect(value).toBeGreaterThan(0);
      if (i) expect(value).toBeLessThan(steps[i - 1]);
    });
  });

  it("表に無い高さを渡しても、端の値になる", () => {
    expect(exposureFor(-30)).toBe(exposureFor(-6));
    expect(exposureFor(90)).toBe(exposureFor(40));
  });

  it("日差しは、低いほど赤く、沈むと消える", () => {
    const evening = sunColorAt(at(3)), day = sunColorAt(at(25)), night = sunColorAt(at(-4));
    expect(evening.r).toBeGreaterThan(evening.g);
    expect(evening.g).toBeGreaterThan(evening.b);
    expect(evening.r / evening.b).toBeGreaterThan(day.r / day.b);
    expect(day.r).toBeGreaterThan(evening.r);
    expect([night.r, night.g, night.b]).toEqual([0, 0, 0]);
  });
});

describe("島の形", () => {
  const terrain = buildTerrain(true);
  const { position, normal } = terrain.attributes;

  it("頂点に、数でない値が混じらない", () => {
    expect([position, normal].every(({ array }) => array.every(Number.isFinite))).toBe(true);
  });

  it("面の表が外を向く（裏返った面は、光が当たらず黒くなる）", () => {
    const n = new Vector3();
    let up = 0, faces = 0;
    for (let i = 0; i < position.count; i++) {
      if (Math.hypot(position.getX(i), position.getZ(i)) > 12 || position.getY(i) < 6) continue;
      faces++;
      if (n.fromBufferAttribute(normal, i).y > 0) up++;
    }
    expect(up / faces).toBeGreaterThan(0.98);
  });

  it("建物を置く所は、平らにならしてある", () => {
    for (const { x, z, y, r } of Object.values(PLACES)) {
      for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        expect(groundAt(x + dx * r * 0.7, z + dz * r * 0.7)).toBeCloseTo(y, 1);
      }
    }
  });

  it("草は、海の中や建物の下には生えない", () => {
    const spots = grassSpots(terrain, 400), { lighthouse } = PLACES;
    for (let i = 0; i < spots.length; i += 4) {
      const [x, y, z] = spots.subarray(i, i + 3);
      expect(y).toBeGreaterThan(2);
      expect(Math.hypot(x - lighthouse.x, z - lighthouse.z)).toBeGreaterThan(4.5);
    }
  });

  it("水ぎわは、台地の縁より外にある", () => {
    for (let i = 0; i < 12; i++) {
      const { x, z } = shoreAt(i / 12 * Math.PI * 2);
      expect(Math.hypot(x / 27, z / 15.5)).toBeGreaterThan(0.75);
      expect(Math.hypot(x, z)).toBeLessThan(50);
    }
  });
});
