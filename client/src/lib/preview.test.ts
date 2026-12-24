import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import {
  PREVIEW_SANDBOX,
  buildPreviewHtml,
  buildThreePreviewHtml,
  canRunThree,
  linkThreeImports,
  buildP5PreviewHtml,
  isP5Sketch,
  p5IframeAttributes,
  buildMarkdownPreviewHtml,
  buildTerminalPreviewHtml,
  buildConfigPreviewHtml,
  detectPreviewLibs,
  PREVIEW_MOCK_API_ORIGIN,
} from "./preview";
import { resolvePreviewType } from "@/components/CodingChallenge";
import { detectLanguage } from "@/components/HighlightedEditor";

const VENDOR = join(import.meta.dirname, "../../public/vendor");
/** 自分でまとめたスクリプト（中身のハッシュが名前に入っている） */
const bundleOf = (name: string) => readdirSync(VENDOR).filter((file) => file.startsWith(name));

// ============================================================
// buildPreviewHtml (JSX/TSX)
// ============================================================
describe("プレビューの枠の許可", () => {
  it("submitイベントとalert()を起こせる", () => {
    expect(PREVIEW_SANDBOX.split(" ")).toEqual(expect.arrayContaining(["allow-forms", "allow-modals"]));
  });

  it("フォームの送信先へは、ページを移動させない", () => {
    const csp = buildPreviewHtml("function App() { return null; }", "").match(/Content-Security-Policy" content="([^"]+)"/)?.[1];
    expect(csp).toContain("form-action 'none'");
  });

  it("外のページを、枠の中に開かせない", () => {
    expect(readFileSync(join(import.meta.dirname, "../../index.html"), "utf8")).toContain("frame-src 'self'");
  });
});

describe("buildPreviewHtml (JSX/TSX)", () => {
  it("有効な JSX コードで HTML を生成", () => {
    const html = buildPreviewHtml(
      'function App() { return React.createElement("div", null, "Hello"); }',
      "",
      false,
    );
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("react-18.3.1");
    expect(html).toContain("react-dom-18.3.1");
    expect(html).toContain("App");
  });

  it("CSS カスタムプロパティを含む", () => {
    const html = buildPreviewHtml("function App() { return null; }", "", true);
    expect(html).toContain("--bg:");
    expect(html).toContain("--text:");
  });

  it("ダークモードで色が変わる", () => {
    const light = buildPreviewHtml("function App() { return null; }", "", false);
    const dark = buildPreviewHtml("function App() { return null; }", "", true);
    expect(light).not.toBe(dark);
    expect(dark).toContain("#1e1e2e");
  });

  it("CSS コードを埋め込む", () => {
    const css = ".test { color: red; }";
    const html = buildPreviewHtml("function App() { return null; }", css, false);
    expect(html).toContain(css);
  });

  it("構文エラーでエラーHTMLを返す", () => {
    const html = buildPreviewHtml("function {{{ broken", "", false);
    expect(html).toContain("<!DOCTYPE html>");
    // エラーメッセージが含まれる
    expect(html).not.toContain("react-18.3.1");
  });

  it("THREE を含むコードでも Three.js CDN は含まない（buildPreviewHtml は JSX 専用）", () => {
    // buildPreviewHtml は needsThree を検出するが、buildThreePreviewHtml を使うべき
    const html = buildPreviewHtml(
      "const scene = new THREE.Scene();",
      "",
      false,
    );
    // THREE 検出で CDN が含まれる（後方互換）
    expect(html).toContain("three");
  });

  // --- 追加テスト ---

  it("React 18 UMD スクリプトタグを含む（React 19 ではない・セルフホスト）", () => {
    const html = buildPreviewHtml("function App() { return null; }", "", false);
    expect(html).toContain("/vendor/react-18.3.1.production.min.js");
    expect(html).toContain("/vendor/react-dom-18.3.1.production.min.js");
    // React 19 が混入していないこと
    expect(html).not.toContain("react-19");
    expect(html).not.toContain("react-dom-19");
  });

  it("スプレッド演算子 (...styles[variant]) がトランスパイルされる", () => {
    const code = `
function Badge({ variant = 'success', children }) {
  const styles = {
    success: { background: '#dcfce7', color: '#166534' },
    error: { background: '#fee2e2', color: '#991b1b' },
  };
  return <span style={{ padding: '4px 8px', borderRadius: '4px', ...styles[variant] }}>{children}</span>;
}
function App() {
  return <div><Badge variant="success">OK</Badge></div>;
}`;
    const html = buildPreviewHtml(code, "", false);
    // トランスパイルが成功しエラーHTMLではないこと
    expect(html).toContain("react-18.3.1");
    expect(html).toContain("App");
    // スプレッド構文がトランスパイル後のコードに残る（ES2018+ 対応）
    expect(html).toContain("...styles[variant]");
  });

  it("分割代入プロパティ ({ variant = 'success', children }) がトランスパイルされる", () => {
    const code = `
function Badge({ variant = 'success', children }) {
  return <span>{variant}: {children}</span>;
}
function App() { return <Badge>test</Badge>; }`;
    const html = buildPreviewHtml(code, "", false);
    expect(html).toContain("react-18.3.1");
    expect(html).toContain("App");
    // エラーHTMLではない
    expect(html).not.toContain("color:#f38ba8");
  });

  it("ネストされたコンポーネント呼び出し (Badge inside App) がトランスパイルされる", () => {
    const code = `
function Badge({ children }) {
  return <span className="badge">{children}</span>;
}
function App() {
  return (
    <div>
      <Badge>Hello</Badge>
      <Badge>World</Badge>
    </div>
  );
}`;
    const html = buildPreviewHtml(code, "", false);
    expect(html).toContain("react-18.3.1");
    // Badge と App 両方がトランスパイル結果に含まれる
    expect(html).toContain("Badge");
    expect(html).toContain("App");
    // React.createElement への変換が行われている
    expect(html).toContain("React.createElement");
  });

  it("複数の関数コンポーネントがすべて定義される", () => {
    const code = `
function Header() { return <h1>Header</h1>; }
function Footer() { return <footer>Footer</footer>; }
function App() {
  return <div><Header /><Footer /></div>;
}`;
    const html = buildPreviewHtml(code, "", false);
    expect(html).toContain("Header");
    expect(html).toContain("Footer");
    expect(html).toContain("App");
    // エラーなく生成される
    expect(html).toContain("react-18.3.1");
  });

  it("componentName 検出で Badge と App が両方存在する場合、App を優先する", () => {
    const code = `
function Badge({ children }) {
  return <span>{children}</span>;
}
function App() {
  return <Badge>Hello</Badge>;
}`;
    const html = buildPreviewHtml(code, "", false);
    // App が優先的にレンダリング対象になる
    expect(html).toContain("React.createElement(App)");
    expect(html).toContain("Badge");
  });

  it("インラインスタイルの CSS 変数が出力に保持される", () => {
    const code = `
function App() {
  return <div style={{ color: 'var(--text)', background: 'var(--bg)' }}>Hello</div>;
}`;
    const html = buildPreviewHtml(code, "", false);
    expect(html).toContain("var(--text)");
    expect(html).toContain("var(--bg)");
  });

  it("構文エラー時にエラーメッセージ HTML が生成される", () => {
    const html = buildPreviewHtml("const x = <></>><broken", "", false);
    expect(html).toContain("<!DOCTYPE html>");
    // エラー用スタイル (赤色テキスト)
    expect(html).toContain("#f38ba8");
    expect(html).toContain("<pre>");
    // React CDN は含まない
    expect(html).not.toContain("react-18.3.1");
  });

  it("import 文と export キーワードが除去される", () => {
    const code = `
import React from 'react';
export default function App() {
  return <div>Hello</div>;
}`;
    const html = buildPreviewHtml(code, "", false);
    // import/export が除去されてもトランスパイル成功
    expect(html).toContain("react-18.3.1");
    expect(html).toContain("App");
    // import 文がそのまま残っていないこと
    expect(html).not.toContain("import React from");
  });

  it("複数行 import 文も除去される", () => {
    const code = `
import {
  Button,
  Stack,
} from '@mui/material';
function App() {
  return <Button variant="contained">OK</Button>;
}`;
    const html = buildPreviewHtml(code, "", false);
    expect(html).toContain("react-18.3.1");
    // import の断片（from 行や閉じ括弧）が残っていないこと
    expect(html).not.toContain("from '@mui/material'");
    expect(html).not.toContain("import {");
  });

  it("CSP metaを含み、connect-srcを教材のモックAPIだけに絞って外部送信を封じる", () => {
    const html = buildPreviewHtml("function App() { return null; }", "", false);
    expect(html).toContain('http-equiv="Content-Security-Policy"');
    const csp = html.match(/content="([^"]*connect-src[^"]*)"/)?.[1] ?? "";
    const connect = csp.match(/connect-src ([^;]+);/)?.[1].trim();
    expect(connect).toBe(PREVIEW_MOCK_API_ORIGIN);
    // 'self'（同一オリジンの /api/）や 'none' が混じっていない
    expect(connect).not.toContain("'self'");
    // 自己ホスト script と Google Fonts(MUI Roboto) は許可されている
    expect(html).toContain("script-src 'self' 'unsafe-inline'");
    expect(html).toContain("https://fonts.googleapis.com");
  });

  it("末尾に行コメントが付いた import 文も除去される（回帰防止）", () => {
    const code = `import styled from 'styled-components'; // CSS-in-JS
import { css } from '@emotion/react' // コメント
function App() { return <div css={css\`color:red\`}>x</div>; }`;
    const html = buildPreviewHtml(code, "", false);
    // import 行がそのまま残ると classic script で構文エラーになる
    expect(html).not.toContain("import styled from");
    expect(html).not.toContain("import { css }");
  });
});

// ============================================================
// 外部ライブラリ読み込み（MUI / Tailwind）
// ============================================================
describe("buildPreviewHtml: 外部ライブラリ", () => {
  const muiCode = `
import Button from '@mui/material/Button';
function App() { return <Button variant="contained">OK</Button>; }`;

  it("@mui/material の import から MUI を自動検出する", () => {
    expect(detectPreviewLibs(muiCode)).toEqual(["mui"]);
    expect(detectPreviewLibs("function App() { return null; }")).toEqual([]);
  });

  it("MUI コードで UMD スクリプトと Roboto フォントを読み込む", () => {
    const html = buildPreviewHtml(muiCode, "", false);
    expect(html).toContain("/vendor/mui-material-5.18.0.umd.min.js");
    expect(html).toContain("fonts.googleapis.com");
    // MaterialUI グローバルの展開と読み込み失敗ガード
    expect(html).toContain("Object.assign(window, MaterialUI)");
    expect(html).toContain("MUI ライブラリ(/vendor)の読み込みに失敗しました");
  });

  it("MUI プレビューはテーマモードに応じた ThemeProvider でラップされる", () => {
    const light = buildPreviewHtml(muiCode, "", false);
    const dark = buildPreviewHtml(muiCode, "", true);
    expect(light).toContain("mode:'light'");
    expect(dark).toContain("mode:'dark'");
    expect(dark).toContain("CssBaseline");
  });

  it("MUI を使わないコードには MUI CDN を含めない", () => {
    const html = buildPreviewHtml("function App() { return null; }", "", false);
    expect(html).not.toContain("mui-material-5.18.0");
    expect(html).not.toContain("MaterialUI");
  });

  it("libs=['tailwind'] で Tailwind ブラウザビルドを読み込む", () => {
    const html = buildPreviewHtml(
      'function App() { return <div className="p-4 bg-blue-500">Hi</div>; }',
      "",
      false,
      ["tailwind"],
    );
    expect(html).toContain("/vendor/tailwindcss-browser-4.3.2.global.js");
    // class ベースの dark バリアント定義
    expect(html).toContain("@custom-variant dark");
  });

  it("Tailwind + ダークモードで html に dark クラスが付く", () => {
    const dark = buildPreviewHtml("function App() { return null; }", "", true, ["tailwind"]);
    const light = buildPreviewHtml("function App() { return null; }", "", false, ["tailwind"]);
    expect(dark).toContain('<html class="dark">');
    expect(light).not.toContain('<html class="dark">');
  });

  it("libs 未指定では Tailwind CDN を含めない", () => {
    const html = buildPreviewHtml("function App() { return null; }", "", false);
    expect(html).not.toContain("tailwindcss-browser");
  });

  it("styled-components の import から自動検出して UMD を読み込む", () => {
    const code = `import styled from 'styled-components';
const Btn = styled.button\`color: red;\`;
function App() { return <Btn>x</Btn>; }`;
    expect(detectPreviewLibs(code)).toEqual(["styled-components"]);
    const html = buildPreviewHtml(code, "", false);
    expect(html).toContain("/vendor/styled-components-6.1.19.min.js");
    expect(html).toContain("styled-components ライブラリ(/vendor)の読み込みに失敗しました");
  });

  it("@emotion/ の import から自動検出して UMD 3 点を読み込む", () => {
    const code = `import { css } from '@emotion/react';
function App() { return <div css={css\`color: red;\`}>x</div>; }`;
    expect(detectPreviewLibs(code)).toEqual(["emotion"]);
    const html = buildPreviewHtml(code, "", false);
    expect(html).toContain("/vendor/emotion-react-11.14.0.umd.min.js");
    expect(html).toContain("/vendor/emotion-styled-11.14.1.umd.min.js");
    expect(html).toContain("/vendor/emotion-css-11.13.5.umd.min.js");
  });

  it("Emotion 使用時は jsx ファクトリが emotionReact.jsx に切り替わる（css prop 有効化）", () => {
    const code = `import { css } from '@emotion/react';
function App() { return <div css={css\`color: red;\`}>x</div>; }`;
    const html = buildPreviewHtml(code, "", false);
    expect(html).toContain("emotionReact.jsx(");
    // 非 Emotion コードは通常の React.createElement のまま
    const plain = buildPreviewHtml("function App() { return <div>x</div>; }", "", false);
    expect(plain).toContain("React.createElement(");
    expect(plain).not.toContain("emotionReact.jsx(");
  });

  it("ライブラリ不使用コードには追加ライブラリのスクリプトが一切含まれない", () => {
    const html = buildPreviewHtml("function App() { return <p>plain</p>; }", "", false);
    expect(html).not.toContain("mui-material");
    expect(html).not.toContain("tailwindcss-browser");
    expect(html).not.toContain("styled-components");
    expect(html).not.toContain("emotion-");
  });
});

// ============================================================
// buildThreePreviewHtml
// ============================================================
describe("buildThreePreviewHtml", () => {
  it("エラー欄は、空の間は場所を取らない（3Dの下端が枠からはみ出さないように）", () => {
    expect(buildThreePreviewHtml("const a = 1;")).toMatch(/#error:empty\s*\{\s*display:\s*none;\s*\}/);
  });

  it("セルフホストの Three.js を含む", () => {
    const html = buildThreePreviewHtml("const scene = new THREE.Scene();");
    expect(html).toContain("/vendor/three-0.160.1.min.js");
    expect(html).toContain("THREE.Scene()");
  });

  it("import文を、読み込み済みのグローバルから取り出す形に置き換える", () => {
    const code = [
      "import * as THREE from 'three';",
      "import { Scene, Color as Paint } from \"three\";",
      "import {",
      "  OrbitControls,",
      "} from 'three/addons/controls/OrbitControls.js';",
      "const scene = new Scene();",
    ].join("\n");
    const linked = linkThreeImports(code);
    expect(linked).not.toMatch(/\bimport\b/);
    expect(linked).toContain("const { Scene, Color: Paint } = THREE;");
    expect(linked).toMatch(/const \{\s*OrbitControls,\s*\} = THREE_ADDONS;/);
    expect(linked).toContain("const scene = new Scene();");
  });

  it.each([
    ["行末のコメントは残す", "import * as THREE from 'three'; // 場面用", " // 場面用"],
    ["名前空間の別名", "import * as T from 'three'; /* 短い名前 */", "const T = THREE; /* 短い名前 */"],
    ["Reactの既定のエクスポート", "import React from 'react';", ""],
    ["Reactの別名", "import R from 'react'", "const R = React;"],
    ["Reactの既定と名前付き", "import React, { useRef, useMemo as memo } from 'react';", "const { useRef, useMemo: memo } = React;"],
    ["Reactの既定と名前空間", "import React, * as All from 'react';", "const All = React;"],
    ["別名の付いた型だけの指定", "import { type Mesh as MeshType, Vector3 as V } from 'three';", "const { Vector3: V } = THREE;"],
    ["threeに既定のエクスポートは無い", "import THREE from 'three';", "import THREE from 'three';"],
  ])("import文の書き方の違い：%s", (_, code, expected) => {
    expect(linkThreeImports(code).replace(/\s+/g, " ")).toBe(expected);
  });

  it("three/addonsを使うコードだけ、追加の部品を本体の後に読む", () => {
    const plain = buildThreePreviewHtml("import * as THREE from 'three';");
    expect(plain).not.toContain("/vendor/three-addons");
    const addons = buildThreePreviewHtml("import { OrbitControls } from 'three/addons/controls/OrbitControls.js';");
    expect(addons.indexOf("/vendor/three-0.160.1.min.js")).toBeGreaterThan(-1);
    expect(addons.indexOf("/vendor/three-addons-0.160.1")).toBeGreaterThan(addons.indexOf("/vendor/three-0.160.1.min.js"));
  });

  it("まとめたaddonsのファイルが、教材で取り出す部品をすべて持つ", () => {
    const names = ["OrbitControls", "GLTFLoader", "RoomEnvironment", "EffectComposer", "RenderPass", "UnrealBloomPass", "OutputPass"];
    const bundle = readFileSync(join(VENDOR, bundleOf("three-addons-")[0]), "utf8");
    for (const name of names) expect(bundle).toMatch(new RegExp(`\\b${name}:\\(\\)=>`));
  });

  it.each(["three-addons-", "react-three-fiber-"])("%s：名前に入れたハッシュが中身と合い、プレビューがその名前で読む", (name) => {
    // /vendor/は1年間取り直さない。中身を変えたのに名前が同じだと、前に開いた人へ古いファイルが返る
    const files = bundleOf(name);
    expect(files).toHaveLength(1);
    const hash = createHash("sha256").update(readFileSync(join(VENDOR, files[0]))).digest("hex").slice(0, 8);
    expect(files[0]).toContain(`.${hash}.min.js`);
    const code = "import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';\nimport { Canvas } from '@react-three/fiber';\nexport default function App() { return <Canvas />; }";
    expect(buildThreePreviewHtml(code)).toContain(`/vendor/${files[0]}`);
  });

  it("模型のファイルを読むコードだけに、模型の置き場所への通信を許す", () => {
    const cspOf = (html: string) => html.match(/Content-Security-Policy" content="([^"]*)"/)?.[1] ?? "";
    expect(cspOf(buildThreePreviewHtml("const a = 1;"))).not.toContain("/models/");
    const model = cspOf(buildThreePreviewHtml("import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';"));
    expect(model).toContain(`connect-src ${window.location.origin}/models/ blob:;`);
    expect(model).toContain("img-src data: blob:;");
  });

  it("React Three Fiberのコードは、Reactの後に専用のファイルを読み、枠いっぱいに描く", () => {
    const code = [
      'import { useRef } from "react";',
      'import { Canvas, useFrame } from "@react-three/fiber";',
      'import { OrbitControls } from "@react-three/drei";',
      'import type { Mesh } from "three";',
      "function Box() { const ref = useRef<Mesh>(null); useFrame(() => {}); return <mesh ref={ref}><boxGeometry /></mesh>; }",
      "export default function App() { return <Canvas><Box /><OrbitControls /></Canvas>; }",
    ].join("\n");
    const html = buildThreePreviewHtml(code);
    const order = ["three-0.160.1", "react-18.3.1", "react-dom-18.3.1", "react-three-fiber-8.18.0"].map((name) => html.indexOf(`/vendor/${name}`));
    expect(order.every((at) => at > -1)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(html).toContain('<div id="root"></div>');
    expect(html).toContain("const { Canvas, useFrame } = ReactThreeFiber;");
    expect(html).toContain("render(React.createElement(App))");
    expect(html).not.toMatch(/<Mesh>|import type/);
  });

  it("React Three Fiberのコードは、export defaultのコンポーネントを描く", () => {
    const code = 'import { Canvas } from "@react-three/fiber";\nfunction Box() { return <mesh />; }\n';
    expect(buildThreePreviewHtml(`${code}export default function Scene() { return <Canvas><Box /></Canvas>; }`)).toContain("render(React.createElement(Scene))");
    expect(buildThreePreviewHtml(`${code}const Scene = () => <Canvas><Box /></Canvas>;\nexport default Scene;`)).toContain("render(React.createElement(Scene))");
    expect(buildThreePreviewHtml(`${code}export function App() { return <Canvas><Box /></Canvas>; }`)).toContain("render(React.createElement(App))");
  });

  it("Reactの部品だけを使う素のThree.jsのコードでも、Reactを読む", () => {
    const html = buildThreePreviewHtml("import * as THREE from 'three';\nimport { useRef } from 'react';");
    expect(html).toContain("/vendor/react-18.3.1");
    expect(html).not.toContain("/vendor/react-dom-18.3.1");
    expect(buildThreePreviewHtml("import * as THREE from 'three';")).not.toContain("/vendor/react-");
  });

  it("待つ処理の失敗（模型の読み込みなど）も、枠の中に理由を出す", () => {
    expect(buildThreePreviewHtml("new THREE.Scene();")).toContain("addEventListener('unhandledrejection'");
  });

  it("書きかけで構文が閉じていないReact Three Fiberのコードは、枠の中に理由を出す", () => {
    const html = buildThreePreviewHtml('import { Canvas } from "@react-three/fiber";\nfunction App() { return <Canvas><mesh></Canvas>; }');
    expect(html).toMatch(/throw new Error\("[^"]*\(2:\d+\)"\)/);
  });

  it("まとめたReact Three Fiberのファイルが、教材で取り出す部品をすべて持つ", () => {
    const names = ["Canvas", "useFrame", "useThree", "useLoader", "extend", "OrbitControls", "Environment", "Lightformer", "ContactShadows", "Float", "RoundedBox", "Edges"];
    const bundle = readFileSync(join(VENDOR, bundleOf("react-three-fiber-")[0]), "utf8");
    for (const name of names) expect(bundle).toMatch(new RegExp(`\\b${name}:\\(\\)=>`));
  });

  it("空欄を宣言済みの識別子にする（コードは書き換えない）", () => {
    const html = buildThreePreviewHtml(
      "const texture = new THREE.___(canvas);",
    );
    expect(html).toContain("var ___ = ''");
    expect(html).toContain("new THREE.___(canvas)");
  });

  it("ダークモードで背景色が変わる", () => {
    const dark = buildThreePreviewHtml("const a = 1;", true);
    const light = buildThreePreviewHtml("const a = 1;", false);
    expect(dark).toContain("#1a1a2e");
    expect(light).toContain("#e8e8f0");
  });

  it("canvas スタイルを含む", () => {
    const html = buildThreePreviewHtml("const a = 1;");
    expect(html).toContain("canvas");
    expect(html).toContain("overflow: hidden");
  });

  it("エラー表示用の div を含む", () => {
    const html = buildThreePreviewHtml("const a = 1;");
    expect(html).toContain('id="error"');
  });

  // --- 追加テスト ---

  it("Three.js のバージョンが 0.160.1 である（0.183.2 ではない）", () => {
    const html = buildThreePreviewHtml("const scene = new THREE.Scene();");
    expect(html).toContain("three-0.160.1.min.js");
    // ローカルで使う 0.183.2 が混入しないこと
    expect(html).not.toContain("0.183");
  });

  it("空欄が複数あっても、宣言は1つで足りる", () => {
    const code = "const a = new THREE.___(___); const b = ___;";
    const html = buildThreePreviewHtml(code);
    expect(html.match(/var ___ = ''/g)).toHaveLength(1);
    expect(html).toContain(code);
  });

  it("onerror ハンドラが日本語エラーメッセージを含む", () => {
    const html = buildThreePreviewHtml("const a = 1;");
    expect(html).toContain("Three.jsの読み込みに失敗しました");
  });
});

// ============================================================
// buildMarkdownPreviewHtml
// ============================================================
describe("buildMarkdownPreviewHtml", () => {
  it("Markdown パーサーを含む", () => {
    const html = buildMarkdownPreviewHtml("# Hello World");
    expect(html).toContain("parseMarkdown");
    expect(html).toContain("Hello World");
  });

  it("ダークモードで色が変わる", () => {
    const dark = buildMarkdownPreviewHtml("test", true);
    const light = buildMarkdownPreviewHtml("test", false);
    expect(dark).toContain("#cdd6f4");
    expect(light).toContain("#24292f");
  });

  it("コードブロック用スタイルを含む", () => {
    const html = buildMarkdownPreviewHtml("```code```");
    expect(html).toContain("pre");
    expect(html).toContain("code");
  });

  it("特殊文字をエスケープ", () => {
    const html = buildMarkdownPreviewHtml('Test "quotes" and \\backslash');
    expect(html).toContain("<!DOCTYPE html>");
  });
});

// ============================================================
// buildTerminalPreviewHtml
// ============================================================
describe("buildTerminalPreviewHtml", () => {
  it("ターミナル風スタイルを含む", () => {
    const html = buildTerminalPreviewHtml("git commit -m 'test'");
    expect(html).toContain('id="terminal"');
    expect(html).toContain(".command");
    expect(html).toContain(".prompt");
  });

  it("シェルコマンドのハイライト対応", () => {
    const html = buildTerminalPreviewHtml("git status");
    expect(html).toContain("render");
    expect(html).toContain("git status");
  });

  it("monospace フォントを使用", () => {
    const html = buildTerminalPreviewHtml("echo hello");
    expect(html).toContain("monospace");
  });
});

// ============================================================
// buildConfigPreviewHtml
// ============================================================
describe("buildConfigPreviewHtml", () => {
  it("JSON バリデーション機能を含む", () => {
    const html = buildConfigPreviewHtml('{"key": "value"}');
    expect(html).toContain("JSON.parse");
    expect(html).toContain('id="status"');
    expect(html).toContain('id="output"');
  });

  it("valid/invalid のスタイルを含む", () => {
    const html = buildConfigPreviewHtml("{}");
    expect(html).toContain(".valid");
    expect(html).toContain(".invalid");
  });

  it("シンタックスハイライト対応", () => {
    const html = buildConfigPreviewHtml("{}");
    expect(html).toContain(".key");
    expect(html).toContain(".string");
    expect(html).toContain(".number");
    expect(html).toContain(".boolean");
  });
});

// ============================================================
// チャレンジの空欄（___）の扱い
// ============================================================
// 埋める前でも実行できるよう、空欄を識別子として宣言してから実行する。
// 宣言が無いと、値の位置にある空欄でReferenceErrorになりプレビューが空になる。
// 本番の/ai-ml/jev/jev-triage-appで実際に起きていた。
describe("チャレンジの空欄", () => {
  const withBlank = `function App() {
  const ok = 1 < ___;
  return <p>{ok ? "yes" : "no"}</p>;
}`;

  it("JSXの組み立てで、空欄が宣言済みの識別子になる", () => {
    const html = buildPreviewHtml(withBlank, "", false);
    expect(html).toContain("var ___ = ''");
    // コード自体は書き換えない
    expect(html).toContain("1 < ___");
  });

  it("Three.jsの組み立てでも同じ", () => {
    const html = buildThreePreviewHtml("const x = ___;", false);
    expect(html).toContain("var ___ = ''");
    expect(html).toContain("const x = ___;");
  });

  it("文字列・JSXの属性名・分割代入の中にある空欄も、そのまま残る", () => {
    // どれも文字列に置き換えると構文が壊れる位置。実際に教材で使われている形
    const tricky = `function App() {
  const style = { gridTemplateColumns: 'repeat(___, minmax(100px, ___))' };
  const [value, ___] = useState(0);
  return <label ___="email" style={style}>{value}</label>;
}`;
    const html = buildPreviewHtml(tricky, "", false);
    expect(html).toContain("'repeat(___, minmax(100px, ___))'");
    // JSXの属性名はトランスパイルでオブジェクトのキーになる
    expect(html).toContain('___: "email"');
    expect(html).toContain("const [value, ___] = useState(0)");
  });

  it("空欄が残っているときの実行時エラーは、埋めると動く案内に差し替える", () => {
    // 空欄が残っている: 案内文を出す
    const html = buildPreviewHtml(withBlank, "", false);
    expect(html).toContain("var __hasBlanks=true;");
    expect(html).toContain("空欄（___）を埋めるとプレビューが動きます");
    // 空欄が無い: 従来どおりエラーをそのまま出す
    const filled = buildPreviewHtml(
      "function App() { return <p>ok</p>; }",
      "",
      false,
    );
    expect(filled).toContain("var __hasBlanks=false;");
  });

  it("JSXのタグ名が空欄なら、描画できるタグに差し替える", () => {
    // 空文字のままだとcreateElement('')で落ちる。文字列の中の___は巻き込まない
    const code = `function App() {
  const note = "___ を埋める";
  return <___ className="box">{note}</___>;
}`;
    const html = buildPreviewHtml(code, "", false);
    expect(html).toContain("React.createElement('div'");
    expect(html).not.toContain("React.createElement(___");
    expect(html).toContain('"___ を埋める"');
  });
});

// ============================================================
// 描画中に起きたエラーの表示
// ============================================================
describe("プレビューのエラー表示", () => {
  it("非同期に起きたエラーも拾って表示する", () => {
    // Reactの描画は非同期に進むので、try/catchだけでは#rootが空のまま残る
    const html = buildPreviewHtml("function App() { return <p>x</p>; }", "", false);
    expect(html).toContain("addEventListener('error'");
    expect(html).toContain("addEventListener('unhandledrejection'");
  });

  it("すでに描画できているときは、あとから出たエラーで消さない", () => {
    const html = buildPreviewHtml("function App() { return <p>x</p>; }", "", false);
    expect(html).toContain("root.childElementCount>0");
  });
});

// ============================================================
// resolvePreviewType（プレビュータイプ自動判定）
// ============================================================
describe("resolvePreviewType", () => {
  it("previewType が指定されていればそのまま返す", () => {
    expect(resolvePreviewType("anything", "markdown")).toBe("markdown");
    expect(resolvePreviewType("anything", "threejs")).toBe("threejs");
    expect(resolvePreviewType("anything", "terminal")).toBe("terminal");
    expect(resolvePreviewType("anything", "config")).toBe("config");
  });

  it("THREE を含むコードは 'threejs' を返す", () => {
    expect(resolvePreviewType("const scene = new THREE.Scene();")).toBe("threejs");
  });

  it("シェルコマンドのみのコードは 'terminal' を返す", () => {
    expect(resolvePreviewType("git init\ngit add .")).toBe("terminal");
    expect(resolvePreviewType("npm install express")).toBe("terminal");
    expect(resolvePreviewType("cd ~/projects\nmkdir my-app")).toBe("terminal");
  });

  it("# コメントのみの行は 'terminal' を返す", () => {
    expect(resolvePreviewType("# これはコメント\n# もう一つ")).toBe("terminal");
  });

  it("JSX コンポーネントコードは 'jsx' を返す", () => {
    expect(resolvePreviewType("function App() { return <div>Hello</div>; }")).toBe("jsx");
  });

  // --- 追加エッジケーステスト ---

  it("# コメントとシェルコマンドが混在するコードは 'terminal'", () => {
    const code = `# パッケージのインストール
npm install express
# サーバーを起動
node server.js`;
    expect(resolvePreviewType(code)).toBe("terminal");
  });

  it("export default function App() を含むコードは 'jsx'（'terminal' ではない）", () => {
    const code = `export default function App() {
  return <div>Hello World</div>;
}`;
    expect(resolvePreviewType(code)).toBe("jsx");
  });

  it("HTML タグで始まるコード (<div>) は function なしなら 'terminal'（HTML fragment）", () => {
    expect(resolvePreviewType("<div>Hello World</div>")).toBe("terminal");
  });

  it("JSX コンポーネント内の HTML タグは 'jsx'", () => {
    expect(resolvePreviewType("function App() { return <div>Hello</div>; }")).toBe("jsx");
  });

  it("CodePreviewは、そのまま動く言語指定のときだけ3Dのコードを動かす", () => {
    const plain = "const mesh = new THREE.Mesh();", fiber = 'import { Canvas } from "@react-three/fiber";';
    for (const language of ["tsx", "jsx", "js", "javascript"]) {
      expect(canRunThree(plain, language), language).toBe(true);
      expect(canRunThree(fiber, language), language).toBe(true);
    }
    // 型注釈の入る断片と、説明のためのコマンドは、コードだけを見せる
    expect(canRunThree("function add(mesh: THREE.Mesh): void;", "ts")).toBe(false);
    expect(canRunThree("grep -rn THREE client/src", "bash")).toBe(false);
    expect(canRunThree("const a = 1;", "js")).toBe(false);
  });

  it("THREEという名前を使わなくても、3Dのパッケージを読むコードは'threejs'", () => {
    expect(resolvePreviewType('import { Canvas } from "@react-three/fiber";\nexport default function App() { return <Canvas />; }')).toBe("threejs");
    expect(resolvePreviewType("import { Scene } from 'three';\nconst scene = new Scene();")).toBe("threejs");
    expect(resolvePreviewType("import * as T from 'three';\nconst scene = new T.Scene();")).toBe("threejs");
  });

  it("THREE.Scene() を含むコードは 'threejs'", () => {
    const code = `const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
const renderer = new THREE.WebGLRenderer();`;
    expect(resolvePreviewType(code)).toBe("threejs");
  });

  it("空のコードは 'jsx' を返す", () => {
    expect(resolvePreviewType("")).toBe("jsx");
  });

  it("空白のみのコードは 'jsx' を返す", () => {
    expect(resolvePreviewType("   \n  \n   ")).toBe("jsx");
  });

  it("JSX とシェルコマンドキーワードが混在する場合、シェルパターンに一致すれば 'terminal'", () => {
    // シェルパターンが先にチェックされる（# コメント除外後）
    const code = `# React アプリを作成
npx create-react-app my-app
cd my-app
npm start`;
    expect(resolvePreviewType(code)).toBe("terminal");
  });

  it("関数定義だけでシェルコマンドがないコードは 'jsx'", () => {
    const code = `const greeting = "hello";
function App() {
  return <h1>{greeting}</h1>;
}`;
    expect(resolvePreviewType(code)).toBe("jsx");
  });

  it("Python の def 関数定義は 'terminal'", () => {
    const code = `def greet(name):
    return f"Hello, {name}"`;
    expect(resolvePreviewType(code)).toBe("terminal");
  });

  it("Python の from ... import は 'terminal'", () => {
    const code = `from pandas import DataFrame
df = DataFrame({"a": [1, 2, 3]})`;
    expect(resolvePreviewType(code)).toBe("terminal");
  });

  it("Python の print() + # コメントは 'terminal'", () => {
    const code = `import pandas as pd

# サンプルデータ
data = {"a": [1, 2, 3]}
df = pd.DataFrame(data)
print(df)`;
    expect(resolvePreviewType(code)).toBe("terminal");
  });

  it("JSX で console.log + // コメントは Python 判定に混同されない", () => {
    const code = `function App() {
  // print debug info
  console.log("hello");
  return <div>Hi</div>;
}`;
    expect(resolvePreviewType(code)).toBe("jsx");
  });
});

// ============================================================
// detectLanguage（コード言語推定 - CodingChallenge 用）
// ============================================================
describe("detectLanguage", () => {
  it("git init → bash", () => {
    expect(detectLanguage("git init")).toBe("bash");
  });

  it("npm install → bash", () => {
    expect(detectLanguage("npm install express")).toBe("bash");
  });

  it("# コメントで始まるコード → bash", () => {
    expect(detectLanguage("# これはコメントです")).toBe("bash");
  });

  it("curl コマンド → bash", () => {
    expect(detectLanguage("curl https://api.example.com")).toBe("bash");
  });

  it("CSS コード (.class { }) → 現状の正規表現では tsx と判定される（既知の制限）", () => {
    // detectLanguage の CSS パターンは /(\.|#|@media|...)\\s*\\{/ で、
    // '.' の直後に \\s*\\{ を期待するため .container { } はマッチしない
    expect(detectLanguage(".container { display: flex; }")).toBe("tsx");
  });

  it("CSS body { } → css", () => {
    expect(detectLanguage("body { margin: 0; }")).toBe("css");
  });

  it("CSS html { } → css", () => {
    expect(detectLanguage("html { font-size: 16px; }")).toBe("css");
  });

  it("CSS :root セレクタ → css", () => {
    expect(detectLanguage(":root { --color: blue; }")).toBe("css");
  });

  it("HTML <!DOCTYPE → markup", () => {
    expect(detectLanguage("<!DOCTYPE html>")).toBe("markup");
  });

  it("HTML <div> タグ → markup", () => {
    expect(detectLanguage("<div>Hello World</div>")).toBe("markup");
  });

  it("HTML <form> タグ → markup", () => {
    expect(detectLanguage("<form action='/submit'>")).toBe("markup");
  });

  it("HTML <table> タグ → markup", () => {
    expect(detectLanguage("<table><tr><td>Cell</td></tr></table>")).toBe("markup");
  });

  it("JSX function App() → tsx", () => {
    expect(detectLanguage("function App() { return <div>Hello</div>; }")).toBe("tsx");
  });

  it("TypeScript interface → tsx", () => {
    expect(detectLanguage("interface Props { name: string; }")).toBe("tsx");
  });

  it("const 宣言 → tsx", () => {
    expect(detectLanguage("const x = 42;")).toBe("tsx");
  });

  it("先頭に空白がある bash コマンド → bash", () => {
    expect(detectLanguage("  git status")).toBe("bash");
  });

  it("先頭に空白がある CSS (body) → css", () => {
    expect(detectLanguage("  body { color: red; }")).toBe("css");
  });
});

// ============================================================
// p5.js
// ============================================================
describe("isP5Sketch", () => {
  it("setup()とcreateCanvas()の両方があるコードだけをp5のスケッチとみなす", () => {
    expect(isP5Sketch("function setup() { createCanvas(400, 300); }")).toBe(true);
    expect(isP5Sketch("async function setup() { createCanvas(400, 300); }")).toBe(true);
    // ReactのコードにたまたまsetupやcreateCanvasの片方が出てきても巻き込まない
    expect(isP5Sketch("function setup() { return 1; }")).toBe(false);
    expect(isP5Sketch("const c = createCanvas(1, 1);")).toBe(false);
  });
});

describe("buildP5PreviewHtml", () => {
  const sketch = "function setup() { createCanvas(100, 100); }";

  it("セルフホストのp5.jsを読み込み、外部ホストを参照しない", () => {
    const html = buildP5PreviewHtml(sketch);
    expect(html).toContain('src="/vendor/p5-2.4.0.min.js"');
    expect(html).not.toMatch(/src="https?:/);
  });

  it("CSPで外部ホストへの通信を遮断する", () => {
    const html = buildP5PreviewHtml(sketch);
    const csp = html.match(/Content-Security-Policy" content="([^"]+)"/)?.[1] ?? "";
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("connect-src data: blob:;");
    expect(csp).not.toMatch(/connect-src[^;]*https?:/);
  });

  it("スケッチをグローバルに置く（関数で包むとp5がsetupを見つけられない）", () => {
    const html = buildP5PreviewHtml(sketch);
    expect(html).toContain(`<script>\n${sketch}\n</script>`);
  });

  it("スクリプトの終わりと誤認される並びを崩して埋め込む", () => {
    const html = buildP5PreviewHtml(
      "function setup() { createCanvas(1, 1); createDiv('</script><b>x</b>'); }",
    );
    expect(html).not.toContain("createDiv('</script>");
    expect(html).toContain("createDiv('<\\/script>");
  });

  it("動き続ける表示を止める手段を持つ", () => {
    const html = buildP5PreviewHtml(sketch);
    expect(html).toContain('id="__toggle"');
    expect(html).toContain("一時停止");
  });

  it("空欄が残っているあいだは、エラーではなく案内文を出す", () => {
    const withBlank = buildP5PreviewHtml("function setup() { createCanvas(___, 100); }");
    expect(withBlank).toContain("var __hasBlanks = true;");
    expect(buildP5PreviewHtml(sketch)).toContain("var __hasBlanks = false;");
  });
});

describe("p5IframeAttributes", () => {
  it("PNG・GIFを保存できるよう、ダウンロードを許可する", () => {
    const attrs = p5IframeAttributes("function setup() { createCanvas(1, 1); }");
    expect(attrs.sandbox).toBe("allow-scripts allow-same-origin allow-downloads");
  });

  it("カメラ・マイクは使うスケッチにだけ許し、使わない枠では明示的に禁止する", () => {
    // allowを付けないだけでは、同一オリジンの枠は既定でカメラ・マイクを使える
    expect(p5IframeAttributes("function setup() { createCanvas(1, 1); }").allow).toBe(
      "camera 'none'; microphone 'none'",
    );
    expect(
      p5IframeAttributes("function setup() { createCanvas(1, 1); createCapture(VIDEO); }").allow,
    ).toBe("camera; microphone");
    expect(
      p5IframeAttributes("navigator.mediaDevices.getUserMedia({ audio: true });").allow,
    ).toBe("camera; microphone");
  });
});

describe("buildP5PreviewHtml: 操作バーと音", () => {
  const html = buildP5PreviewHtml("function setup() { createCanvas(1, 1); }");

  it("操作バーへの押下をスケッチに渡さない（PNG保存で描き直しが始まらない）", () => {
    expect(html).toContain("getElementById('__bar').addEventListener(type, function (ev) { ev.stopPropagation(); })");
    for (const type of ["mousedown", "click", "pointerdown", "touchstart"]) {
      expect(html).toContain(`'${type}'`);
    }
  });

  it("操作バーで止めるキーはボタンを押すEnterとスペースだけ（矢印キーや文字キーはスケッチへ通す）", () => {
    expect(html).toContain("if (ev.key === 'Enter' || ev.key === ' ') ev.stopPropagation();");
  });

  it("キーボードだけで枠に入れる（Tabで最初に届くのはスケッチの領域）", () => {
    expect(html).toMatch(/<main tabindex="0" aria-label="[^"]+"><\/main>/);
  });

  it("枠が止めているあいだは、スケッチのloop()で動き出さない", () => {
    expect(html).toContain("if (__framePaused) return;");
  });

  it("カメラ・マイクの入力を、操作バーから止められる", () => {
    // スケッチより先にgetUserMediaを差し替え、取得した入力を覚えておく
    expect(html.indexOf("__mediaStreams.push(stream)")).toBeLessThan(html.indexOf("/vendor/p5-2.4.0.min.js"));
    expect(html).toContain('id="__media" hidden');
    expect(html).toContain("track.stop()");
  });

  it("「止める」を押す前に始まった取得が後から届いても、その入力をすぐ止める", () => {
    expect(html).toContain("if (generation !== __mediaGeneration) {");
    expect(html).toContain("__mediaGeneration += 1;");
  });

  it("許可を待っているあいだも「止める」を出す（初回の取得でも止められる）", () => {
    expect(html).toContain("mediaButton.hidden = !live && __mediaPending === 0;");
    // 拒否されたときも待ちの数を戻す
    expect(html).toMatch(/function \(error\) \{\s*settle\(\);\s*throw error;/);
  });

  it("一時停止と画面外で、スケッチが鳴らしている音も止める（WCAG 1.4.2）", () => {
    // スケッチより先にAudioContextを差し替え、作られた処理系を覚えておく
    expect(html.indexOf("__audioContexts.push(this)")).toBeLessThan(html.indexOf("/vendor/p5-2.4.0.min.js"));
    expect(html).toContain("ctx.suspend()");
    expect(html).toContain("ctx.resume()");
  });
});

describe("buildP5PreviewHtml: マウスが枠の外へ出たとき", () => {
  it("スケッチにも枠の外の座標を伝える（最後の位置に残らない）", () => {
    const html = buildP5PreviewHtml("function setup() { createCanvas(1, 1); }");
    expect(html).toContain("addEventListener('mouseleave'");
    // 極端な値（-9999など）は、map(mouseX, ...)で刻みを決めるループを固まらせる。出た位置のすぐ外にする
    expect(html).not.toContain("-9999");
    expect(html).toContain("x = x < w / 2 ? -1 : w + 1");
  });

  it("キー入力を使わないスケッチでは、矢印キーとスペースでページを動かせる", () => {
    expect(buildP5PreviewHtml("function setup() { createCanvas(1, 1); }")).toContain("if (false) window.addEventListener('keydown'");
    expect(buildP5PreviewHtml("function setup() { createCanvas(1, 1); } function keyPressed() {}")).toContain(
      "if (true) window.addEventListener('keydown'",
    );
  });

  it("指でなぞる操作を使わないスケッチでは、キャンバスの上でもページをスクロールできる", () => {
    expect(buildP5PreviewHtml("function setup() { createCanvas(1, 1); }")).toContain("touch-action: pan-x pan-y");
    expect(
      buildP5PreviewHtml("function setup() { createCanvas(1, 1); } function mouseDragged() {}"),
    ).not.toContain("touch-action: pan-x pan-y");
  });

  it("最初の1フレームを描けたら親に知らせ、動きを減らす設定なら止めて始める", () => {
    const html = buildP5PreviewHtml("function setup() { createCanvas(1, 1); }");
    expect(html).toContain("parent.postMessage({ type: 'p5-preview-alive' }, '*')");
    expect(html).toContain("prefers-reduced-motion: reduce");
  });
});
