// 色の計算。見本の部品はここだけを使う。
// コントラスト比はWCAG 2.2の定義、色の差はCSS Color 4のdeltaEOKに合わせる。

/** 0〜255の赤・緑・青 */
export type Rgb = readonly [number, number, number];

/** 色相は0〜360、鮮やかさと明るさは0〜100 */
export interface Hsl {
  h: number;
  s: number;
  l: number;
}

/** 「#RGB」か「#RRGGBB」を読む。#は無くてもよい。読めなければnull */
export function parseHex(text: string): Rgb | null {
  const hex = text.trim().replace(/^#/, "");
  if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) return null;
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
  const at = (i: number) => parseInt(full.slice(i, i + 2), 16);
  return [at(0), at(2), at(4)];
}

/** 作例の色のように、読めると分かっている16進に使う */
export function rgbOf(hex: string): Rgb {
  const rgb = parseHex(hex);
  if (!rgb) throw new Error(`色として読めない: ${hex}`);
  return rgb;
}

export function toHex(rgb: Rgb): string {
  return `#${rgb
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`.toUpperCase();
}

export function toHsl(rgb: Rgb): Hsl {
  const [r, g, b] = rgb.map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l: l * 100 };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h =
    max === r
      ? ((g - b) / d + 6) % 6
      : max === g
        ? (b - r) / d + 2
        : (r - g) / d + 4;
  return { h: h * 60, s: s * 100, l: l * 100 };
}

export function fromHsl({ h, s, l }: Hsl): Rgb {
  const light = l / 100;
  const a = (s / 100) * Math.min(light, 1 - light);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return 255 * (light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return [channel(0), channel(8), channel(4)];
}

/** sRGBの0〜255を、明るさに比例する0〜1に直す */
function toLinear(value: number): number {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function fromLinear(value: number): number {
  const v = Math.min(1, Math.max(0, value));
  return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
}

/** WCAG 2.2の相対輝度 */
export function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.2のコントラスト比（1〜21） */
export function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** 切り捨てて見せる。四捨五入だと、足りない4.499が「4.50」に見える */
export function formatRatio(ratio: number): string {
  return `${(Math.floor(ratio * 100 + 1e-9) / 100).toFixed(2)}:1`;
}

/** 色の見え方。最後の3つは近似 */
export const VISIONS = [
  { id: "normal", label: "変えない" },
  { id: "protan", label: "1型（P型）" },
  { id: "deutan", label: "2型（D型）" },
  { id: "tritan", label: "3型（T型）" },
  { id: "luminance", label: "明るさだけ" },
] as const;

export type Vision = (typeof VISIONS)[number]["id"];

type Matrix = readonly [Rgb, Rgb, Rgb];

/** Chromiumの開発者ツールが使う行列と同じ値。線形sRGBに掛ける */
const VISION_MATRIX: Record<Exclude<Vision, "normal">, Matrix> = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritan: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
  luminance: [
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
  ],
};

/** その見え方での色を近似する */
export function seenAs(rgb: Rgb, vision: Vision): Rgb {
  if (vision === "normal") return rgb;
  const [r, g, b] = rgb.map(toLinear);
  const [x, y, z] = VISION_MATRIX[vision].map((row) =>
    Math.round(fromLinear(row[0] * r + row[1] * g + row[2] * b)),
  );
  return [x, y, z];
}

function toOklab(rgb: Rgb): Rgb {
  const [r, g, b] = rgb.map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** 2色がどれだけ違って見えるか（deltaEOK）。0なら同じ色 */
export function colorDifference(a: Rgb, b: Rgb): number {
  const [p, q] = [toOklab(a), toOklab(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}
