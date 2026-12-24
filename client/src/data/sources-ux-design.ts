// UXデザインマニュアルの操作できる見本が依拠する一次情報。書式と規則はsources.tsと同じ（引用は逐語のみ）。
import type { Source } from "./sources";

const VISUAL_DESIGN = "/ux-design/ui-design/visual-design";
const DESIGN_TOKENS = "/ux-design/for-designers/design-tokens-for-designers";
const FIGMA_PROTOTYPE = "/ux-design/prototyping/figma-prototype";

export const UX_DESIGN_SOURCES: Source[] = [
  {
    id: "ux-wcag22",
    title: "Web Content Accessibility Guidelines (WCAG) 2.2",
    url: "https://www.w3.org/TR/WCAG22/",
    kind: "standard",
    verifiedAt: "2026-12-24",
    quotes: [
      "The visual presentation of text and images of text has a contrast ratio of at least 4.5:1, except for the following:",
      "Large-scale text and images of large-scale text have a contrast ratio of at least 3:1",
      "Contrast ratios can range from 1 to 21 (commonly written 1:1 to 21:1).",
    ],
    usedBy: [VISUAL_DESIGN, DESIGN_TOKENS],
  },
  {
    id: "ux-wcag22-contrast-minimum",
    title: "Understanding SC 1.4.3: Contrast (Minimum)",
    url: "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum",
    kind: "standard",
    verifiedAt: "2026-12-24",
    quotes: [
      "the computed values should not be rounded (e.g., 4.499:1 would not meet the 4.5:1 threshold).",
      "sizes in points and CSS pixels is 1pt = 1.333px, therefore 14pt and 18pt are equivalent to approximately 18.5px and 24px.",
    ],
    usedBy: [VISUAL_DESIGN],
  },
  {
    id: "ux-css-color-4",
    title: "CSS Color Module Level 4",
    url: "https://www.w3.org/TR/css-color-4/",
    kind: "standard",
    verifiedAt: "2026-12-24",
    quotes: ["one JND is an OkLCh difference of 0.02."],
    usedBy: [VISUAL_DESIGN],
  },
  {
    id: "ux-color-vision-chromium",
    title: "色の見え方の近似を、Chromiumの色覚の再現と比べた結果",
    kind: "measured",
    verifiedAt: "2026-12-24",
    reproduce:
      "Chromium 158.0.8127.36をPlaywrightで開き、CDPのEmulation.setEmulatedVisionDeficiencyをprotanopia・deuteranopia・tritanopia・achromatopsiaに順に切り替え、8色の四角のスクリーンショットの画素を、見本の計算（client/src/features/ux-design/core/color.tsのseenAs）と比べる",
    note: "8色×4種類のすべてで、赤・緑・青の差は±1以内だった。その画素の値はcolor.test.tsに置いてある。確かめたのは計算どうしの一致で、実際の人の見え方との一致ではない",
    usedBy: [VISUAL_DESIGN],
  },
  {
    id: "ux-dtcg-format",
    title: "Design Tokens Format Module 2025.10",
    url: "https://www.w3.org/community/reports/design-tokens/CG-FINAL-format-20251028/",
    kind: "standard",
    verifiedAt: "2026-12-24",
    quotes: [
      "An object with a $value property is a token.",
      "The curly brace syntax is specifically designed for referencing complete token values and always resolves to the $value property of the target token.",
      "Alternatively, it can inherit a type from one of its parent groups, or be an alias of a token that has the desired type.",
    ],
    usedBy: [DESIGN_TOKENS],
  },
  {
    id: "ux-dtcg-color",
    title: "Design Tokens Color Module 2025.10",
    url: "https://www.w3.org/community/reports/design-tokens/CG-FINAL-color-20251028/",
    kind: "standard",
    verifiedAt: "2026-12-24",
    quotes: [
      "A string that specifies the color space or color model.",
      "The fallback color MUST be formatted in 6 digit CSS hex color notation format to avoid conflicts with the provided alpha value.",
    ],
    usedBy: [DESIGN_TOKENS],
  },
  {
    id: "ux-dtcg-resolver",
    title: "Design Tokens Resolver Module 2025.10",
    url: "https://www.w3.org/community/reports/design-tokens/CG-FINAL-resolver-20251028/",
    kind: "standard",
    verifiedAt: "2026-12-24",
    quotes: [
      "Theming, such as light mode, dark mode, and high contrast color modes",
    ],
    usedBy: [DESIGN_TOKENS],
  },
  {
    id: "ux-media-queries-5",
    title: "Media Queries Level 5: prefers-reduced-motion",
    url: "https://www.w3.org/TR/mediaqueries-5/",
    kind: "standard",
    verifiedAt: "2026-12-24",
    quotes: [
      "The prefers-reduced-motion media feature is used to detect if the user has requested the system minimize the amount of non-essential motion it uses.",
    ],
    usedBy: [FIGMA_PROTOTYPE],
  },
  {
    id: "ux-figma-plugin-typings",
    title: "Figmaの公式の型定義（@figma/plugin-typings）の、遷移の種類",
    url: "https://raw.githubusercontent.com/figma/plugin-typings/master/plugin-api.d.ts",
    kind: "official-repo",
    verifiedAt: "2026-12-24",
    quotes: [
      "readonly type: 'DISSOLVE' | 'SMART_ANIMATE' | 'SCROLL_ANIMATE'",
      "readonly type: 'MOVE_IN' | 'MOVE_OUT' | 'PUSH' | 'SLIDE_IN' | 'SLIDE_OUT'",
    ],
    usedBy: [FIGMA_PROTOTYPE],
  },
];
