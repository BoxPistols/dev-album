// Three.jsマニュアルの実践編が依拠する一次情報。書式と規則はsources.tsと同じ（引用は逐語のみ）。
// 文書は、このサイトで動かしているバージョンに固定してある。数値と見え方は、デモのコードを動かして確かめている。
import type { Source } from "./sources";

const GITHUB_RAW = "https://raw.githubusercontent.com";
const R3F = `${GITHUB_RAW}/pmndrs/react-three-fiber/v9.8.2/docs`;
const DREI = `${GITHUB_RAW}/pmndrs/drei/v10.7.9/docs`;

const BASICS = "/threejs/practical/r3f-basics";
const DREI_PAGE = "/threejs/practical/r3f-drei";
const SCENE = "/threejs/practical/portfolio-scene";

export const THREEJS_PRACTICAL_SOURCES: Source[] = [
  {
    id: "practical-r3f-introduction",
    title: "React Three Fiber v9.8.2: Introduction（Reactとのバージョンの組み合わせ）",
    url: `${R3F}/getting-started/introduction.mdx`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: ["@react-three/fiber@8 pairs with react@18, @react-three/fiber@9 pairs with react@19."],
    usedBy: [BASICS],
  },
  {
    id: "practical-r3f-objects",
    title: "React Three Fiber v9.8.2: Objects（args・extend・片付け）",
    url: `${R3F}/API/objects.mdx`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "In React Three Fiber, constructor arguments are always passed as an array via `args`. If args change later on, the object must naturally get reconstructed from scratch!",
      "The `extend` function extends React Three Fiber's catalogue of JSX elements.",
      "hence React Three Fiber will attempt to free resources for you by calling `object.dispose()`, if present, on all unmounted objects.",
    ],
    usedBy: [BASICS, SCENE],
  },
  {
    id: "practical-r3f-canvas",
    title: "React Three Fiber v9.8.2: Canvas（既定の設定）",
    url: `${R3F}/API/canvas.mdx`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "Use `THREE.NoToneMapping` instead of `THREE.ACESFilmicToneMapping`",
      "Pixel-ratio, use `window.devicePixelRatio`, or automatic: [min, max]",
    ],
    usedBy: [BASICS],
  },
  {
    id: "practical-r3f-hooks",
    title: "React Three Fiber v9.8.2: Hooks（useFrameと優先度）",
    url: `${R3F}/API/hooks.mdx`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "You should never setState in there!",
      "Callbacks will be executed in order of ascending priority values (lowest first, highest last.), similar to the DOM's z-order.",
      "This will cause React Three Fiber to disable automatic rendering altogether.",
      "but it can be useful if you really must order the sequence of useFrames across the component tree.",
    ],
    usedBy: [BASICS, SCENE],
  },
  {
    id: "practical-r3f-events",
    title: "React Three Fiber v9.8.2: Events（重なった物とクリック）",
    url: `${R3F}/API/events.mdx`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "`event.stopPropagation()` doesn't just stop this event from bubbling up, it also stops it from being delivered to farther objects (objects behind this one).",
      "Distance between mouse down and mouse up event in pixels",
    ],
    usedBy: [BASICS],
  },
  {
    id: "practical-r3f-pitfalls",
    title: "React Three Fiber v9.8.2: Performance pitfalls（状態と、描くたびの更新）",
    url: `${R3F}/advanced/pitfalls.mdx`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "You might be tempted to setState inside `useFrame` but there is no reason to.",
      "You would only complicate something as simple as an update by routing it through React's scheduler, triggering component render etc.",
    ],
    usedBy: [BASICS, SCENE],
  },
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
    id: "practical-khronos-neutral",
    title: "Khronos PBR Neutral Tone Mapper（NeutralToneMappingの元になった式）",
    url: `${GITHUB_RAW}/KhronosGroup/ToneMapping/main/PBR_Neutral/README.md`,
    kind: "official-repo",
    verifiedAt: "2026-12-23",
    quotes: [
      "This tone mapper does not apply any gamut mapping",
      "there are no hue shifts (angle around the white axis)",
    ],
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
    usedBy: [DREI_PAGE, SCENE],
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
  {
    id: "practical-next-lazy-loading",
    title: "Next.js v16.0.0: How to lazy load Client Components and libraries",
    url: `${GITHUB_RAW}/vercel/next.js/v16.0.0/docs/01-app/02-guides/lazy-loading.mdx`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: ["`ssr: false` option will only work for Client Components"],
    usedBy: [SCENE],
  },
  {
    id: "practical-wcag-contrast",
    title: "WCAG 2.2: 達成基準1.4.3 Contrast (Minimum)",
    url: "https://www.w3.org/TR/2024/REC-WCAG22-20241212/",
    kind: "standard",
    verifiedAt: "2026-12-23",
    quotes: ["The visual presentation of text and images of text has a contrast ratio of at least 4.5:1"],
    usedBy: [SCENE],
  },
];
