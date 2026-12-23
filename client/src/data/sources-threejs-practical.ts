// Three.jsマニュアルの実践編が依拠する一次情報。書式と規則はsources.tsと同じ（引用は逐語のみ）。
// 文書は、このサイトで動かしているバージョンに固定してある。数値と見え方は、デモのコードを動かして確かめている。
import type { Source } from "./sources";

const GITHUB_RAW = "https://raw.githubusercontent.com";
const DREI = `${GITHUB_RAW}/pmndrs/drei/v10.7.9/docs`;

const DREI_PAGE = "/threejs/practical/r3f-drei";

export const THREEJS_PRACTICAL_SOURCES: Source[] = [
  {
    id: "practical-drei-environment",
    title: "drei v10.7.9: Environment（presetと、中に置いた物の撮影）",
    url: `${DREI}/staging/environment.mdx`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "`preset` property is not meant to be used in production environments and may fail as it relies on CDNs.",
      "It will render the contents into an off-buffer and film a single frame with a cube camera",
    ],
    usedBy: [DREI_PAGE],
  },
  {
    id: "practical-drei-lightformer",
    title: "drei v10.7.9: Lightformer",
    url: `${DREI}/staging/lightformer.mdx`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: ["This component draws flat rectangles, circles or rings, mimicking the look of a light-former."],
    usedBy: [DREI_PAGE],
  },
  {
    id: "practical-drei-contact-shadows",
    title: "drei v10.7.9: ContactShadows",
    url: `${DREI}/staging/contact-shadows.mdx`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "Since this is a rather expensive effect you can limit the amount of frames it renders when your objects are static.",
    ],
    note: "高さを0より大きくすると影が出ないことは、このページの模型を描いて確かめた",
    usedBy: [DREI_PAGE],
  },
  {
    id: "practical-drei-accumulative-shadows",
    title: "drei v10.7.9: AccumulativeShadows",
    url: `${DREI}/staging/accumulative-shadows.mdx`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "A planar, Y-up oriented shadow-catcher that can accumulate into soft shadows and has zero performance impact after all frames have accumulated.",
    ],
    usedBy: [DREI_PAGE],
  },
  {
    id: "practical-drei-use-gltf",
    title: "drei v10.7.9: Gltf / useGLTF（Dracoの圧縮を戻すプログラム）",
    url: `${DREI}/loaders/gltf-use-gltf.mdx`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "It defaults to CDN loaded draco binaries",
      "But you can also use your own draco binaries by passing a path:",
    ],
    usedBy: [DREI_PAGE],
  },
  {
    id: "practical-drei-html",
    title: "drei v10.7.9: Html（重なりの順番と、隠れ方）",
    url: `${DREI}/misc/html.mdx`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "Z-order range (default=[16777271, 0])",
      "Html can hide behind geometry using the `occlude` prop.",
    ],
    usedBy: [DREI_PAGE],
  },
  {
    id: "practical-drei-performance-monitor",
    title: "drei v10.7.9: PerformanceMonitor",
    url: `${DREI}/performances/performance-monitor.mdx`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "This component will collect the average fps (frames per second) over time.",
      "Typically you would reduce the quality of your scene, the resolution, effects, the amount of stuff to render, or, increase it if you have enough framerate to fill.",
    ],
    usedBy: [DREI_PAGE],
  },
  {
    id: "practical-troika-fonts",
    title: "troika-three-text v0.52.5: README（フォントの取り寄せ先。dreiの<Text>が使っている）",
    url: `${GITHUB_RAW}/protectwise/troika/v0.52.5/packages/troika-three-text/README.md`,
    kind: "official-repo",
    verifiedAt: "2026-12-23",
    quotes: [
      "By default, the unicode-font-resolver data index and font files are loaded from the [jsDelivr CDN](https://www.jsdelivr.com/).",
    ],
    usedBy: [DREI_PAGE],
  },
];
