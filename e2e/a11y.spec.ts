import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { manuals } from "../client/src/lib/navigation";

// ============================================================
// アクセシビリティ自動検査（axe-core）
// a11y を教材で説く以上、アプリ自身が基本水準を満たすことを CI で保証する。
// critical / serious 違反ゼロを不変条件とし、Light / Dark / Dracula の
// 3 テーマすべてで検査する（テーマ別のコントラスト破綻を CI で捕捉するため）。
// ============================================================

const PAGES = [
  { path: "/", name: "ランディング" },
  // 学び方マニュアル（一覧の先頭に置く新マニュアル）。独自のブランド色を持つので
  // 3 テーマとも当てる。表・内部リンク・外部リンク・コードブロックを含むページを選ぶ
  { path: "/learning", name: "学び方 Home" },
  { path: "/learning/sources/search-technique", name: "検索の技術（表・外部リンク）" },
  { path: "/react", name: "React マニュアル Home" },
  { path: "/react/mui/intro", name: "MUI 入門（ライブプレビュー含む）" },
  { path: "/react/accessibility/semantic-aria", name: "アクセシビリティ教材" },
  { path: "/ux-design", name: "UX デザイン Home" },
  // UXデザインの操作できる見本（図・並べ替え・色の変更・遷移）
  { path: "/ux-design/ux-foundations/design-process", name: "UX（ひし形のつまみ）" },
  { path: "/ux-design/ia-wireframe/wireframe", name: "UX（部品の並べ替え）" },
  { path: "/ux-design/ui-design/design-system", name: "UX（直書きとトークンの比較）" },
  { path: "/ux-design/prototyping/figma-prototype", name: "UX（遷移の種類と時間）" },
  { path: "/training", name: "トレーニング" },
  // コードブロック（テンプレートリテラル ${} 補間を含む）のシンタックス色コントラスト回帰を捕捉する
  { path: "/react/testing/playwright-e2e", name: "テスト戦略（コードブロック多数）" },
  // マニュアル別ブランドカラー（index.css の [data-manual] が primary 系を上書きする）は
  // マニュアルごとに別の色値になる。1 マニュアルでも検査を欠くとその色だけコントラスト
  // 未達を見逃すため、上書きを持つマニュアルすべてから代表 1 ページを取る。
  { path: "/git/environment/prerequisites", name: "Git（ブランド色）" },
  { path: "/git/workflow/history", name: "Git（練習用の端末2つ・表）" },
  { path: "/claude-code/getting-started/why-claude-code", name: "Claude Code（ブランド色）" },
  // 学習パス再編で追加したページ。表・コードブロック・VerifiedBox・外部リンクを含むので
  // 3 テーマとも個別に当てる（代表ページの抜き取りでは新規ページの退行を捕捉できない）。
  { path: "/claude-code/claude-core/explore-plan-code-commit", name: "探索→計画→コード→コミット" },
  { path: "/claude-code/claude-core/project-rules", name: "CLAUDE.md と rules（表）" },
  { path: "/claude-code/claude-core/permission-modes", name: "パーミッションモード（表）" },
  { path: "/claude-code/agent-extensions/skills-deep-dive", name: "Skills 深掘り（表）" },
  { path: "/claude-code/best-practices/verification-and-trust", name: "検証スキル" },
  { path: "/claude-code/best-practices/browser-verification", name: "ブラウザと画面での検証" },
  // 章立ての組み替えで追加した比較ページ。表が 2 つ、内部リンクと外部リンクを含む。
  { path: "/claude-code/multi-ai/file-map", name: "AI 向けファイル早見表（表）" },
  { path: "/threejs", name: "Three.js Home（使い分けの表・横棒）" },
  { path: "/threejs/basics/scene", name: "Three.js（ブランド色）" },
  { path: "/threejs/modeling/lighthouse", name: "Three.js（模型を見分ける演習・表）" },
  { path: "/threejs/modeling/crane", name: "Three.js（クレーンのスライダーと荷役の操作）" },
  { path: "/ai-ml", name: "AI・ML Home（使い分けの表・グラフ）" },
  { path: "/ai-ml/ai-overview/landscape", name: "AI・ML（ブランド色）" },
  // Jevセクション。プレビュー付きCodingChallengeと表を含む
  { path: "/ai-ml/jev/jev-triage-app", name: "Jev（プレビュー付きチャレンジ）" },
  { path: "/ai-ml/jev/jev-app-ideas", name: "Jev（アイデア一覧・内部リンク）" },
  // 計測パネルとしきい値ラボ。スライダー、ライブリージョン、行見出しつきの表を含む
  { path: "/ai-ml/jev/jev-dashboard-app", name: "Jev（計測パネル）" },
  { path: "/ai-ml/jev/jev-design-search-app", name: "Jev（重みのスライダー）" },
  { path: "/api/quickstart", name: "API 設計（ブランド色）" },
  { path: "/api/rest-design/caching", name: "API設計（送信画面・控えの図）" },
  { path: "/api/openapi/document-structure", name: "API設計（仕様書の検証）" },
  { path: "/api/openapi/swagger-ui", name: "API設計（仕様書から作った画面）" },
  { path: "/api/practice/react", name: "API設計（返事を届ける図）" },
  { path: "/vue", name: "Vue Home（使い分けの表・グラフ）" },
  { path: "/vue/basics/setup", name: "Vue / Nuxt（ブランド色）" },
  // Goマニュアル。ブランド色・図・演習・WebAssemblyのアプリを含む
  { path: "/go", name: "Go Home（更新チェッカー）" },
  { path: "/go/basics/setup", name: "Go（OSの切り替え・コマンドの表）" },
  { path: "/go/basics/syntax", name: "Go（つまみの図・演習）" },
  { path: "/go/basics/functions", name: "Go（1行を分ける図・deferの図）" },
  { path: "/go/basics/collections", name: "Go（前回と比べる図）" },
  { path: "/go/types/structs-methods", name: "Go（XMLと型を結ぶ図）" },
  { path: "/go/types/interfaces", name: "Go（フィードを貼る図）" },
  { path: "/go/types/errors", name: "Go（エラーの包みの図）" },
  { path: "/go/types/generics", name: "Go（前回の記事を覚える図）" },
  { path: "/go/concurrency/fetch", name: "Go（URLの図・場合の表）" },
  { path: "/go/concurrency/goroutines-channels", name: "Go（待ち時間の図）" },
  { path: "/go/concurrency/context-sync", name: "Go（上限を決める図）" },
  { path: "/go/practice/testing", name: "Go（テストの結果の図）" },
  { path: "/go/practice/http-server", name: "Go（画面とのやり取りの図）" },
  { path: "/go/practice/notify", name: "Go（待つ・止めるの図）" },
  { path: "/go/practice/modules-tooling", name: "Go（配る先を選ぶ図）" },
  { path: "/go/practice/discover", name: "Go（フィードを探す図）" },
  // Rustマニュアル。ブランド色・図・演習・WebAssemblyのアプリを含む
  { path: "/rust", name: "Rust Home（明細アプリ）" },
  { path: "/rust/ownership/move", name: "Rust（所有権の図・演習）" },
  { path: "/rust/ownership/borrow", name: "Rust（借用の範囲の図）" },
  { path: "/rust/model/setup", name: "Rust（OSの切り替え・フォルダの図）" },
  { path: "/rust/model/split", name: "Rust（文字の図・ターミナル・全コード）" },
  { path: "/rust/model/struct", name: "Rust（列を型に入れる図）" },
  { path: "/rust/errors/option", name: "Rust（行の検査・入力欄）" },
  { path: "/rust/errors/result", name: "Rust（見出しの検査・入力欄）" },
  { path: "/rust/errors/file", name: "Rust（文字コードの図）" },
  { path: "/rust/summary/totals", name: "Rust（合計の図）" },
  { path: "/rust/summary/recurring", name: "Rust（月のマス）" },
  { path: "/rust/summary/tests", name: "Rust（テストの一覧）" },
  { path: "/rust/web/wasm", name: "Rust（受け渡しの図）" },
  { path: "/rust/web/page", name: "Rust（アプリの画面の枠）" },
  { path: "/rust/web/publish", name: "Rust（確認リスト・URLの図）" },
  { path: "/rust/web/raises", name: "Rust（値上げの図）" },
  // 講座で作るアプリの画面。サイトの部品とCSSを使わないので、別に当てる
  { path: "/apps/meisai/index.html", name: "明細アプリの画面" },
  // Laravel Rustマニュアル。ブランド色・表・画像を含む
  { path: "/laravel-rust", name: "Laravel Rust Home" },
  { path: "/laravel-rust/build/customers", name: "Laravel Rust（ブランド色・表・画像）" },
  { path: "/security", name: "Security Home" },
  { path: "/security/injection/sql-injection", name: "Security（演習・エディタ・通信の表示）" },
  { path: "/security/access/csrf", name: "Security（表・演習）" },
  // p5.jsマニュアル。ブランド色と、スケッチのプレビュー枠（iframe）を含む
  { path: "/p5js", name: "p5.js Home" },
  { path: "/p5js/basics/first-sketch", name: "p5.js（ブランド色・スケッチのプレビュー）" },
  // Three.jsのデータ可視化編。スライダー・切り替えボタン・表・ページ内に直接描く3D・記録の一覧を含む
  { path: "/threejs/dataviz/overview", name: "データ可視化編（全体像・プレビュー）" },
  { path: "/threejs/dataviz/shading", name: "データ可視化編（スライダーと切り替え）" },
  { path: "/threejs/dataviz/react", name: "データ可視化編（ページ内の3D・記録の一覧）" },
  { path: "/threejs/dataviz/performance", name: "データ可視化編（計測と表）" },
  // 海のシェーダー編。3択の切り替え・スライダー・表・チャレンジを含む
  { path: "/threejs/ocean/normals", name: "海のシェーダー編（切り替えと表）" },
  // 部品に分けたコードの一覧・止めるボタン・全画面のボタン・天候の切り替え・出典欄を含む
  { path: "/threejs/ocean/voyage", name: "海のシェーダー編（部品の一覧と天候の切り替え）" },
] as const;

// ThemeContext は html に付与するクラスでテーマを切り替える（dark / dark+dark-soft）
const THEMES = [
  { name: "Light", classes: [] as string[] },
  { name: "Dark", classes: ["dark"] },
  { name: "Dracula", classes: ["dark", "dark-soft"] },
] as const;

// 1件ずつ自分のページを開くので、順番には頼らない。1つのファイルの中も並べて走らせ、
// ページを足しても、CIの制限の10分に収まるようにする
test.describe.configure({ mode: "parallel" });

for (const theme of THEMES) {
  for (const { path, name } of PAGES) {
    test(`[${theme.name}] ${name} (${path}): critical/serious な a11y 違反がない`, async ({
      page,
    }) => {
      test.setTimeout(60_000);
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.locator("h1").first()).toBeVisible({ timeout: 15_000 });

      // テーマクラスを直接適用（ThemeContext と同じ html クラス）
      await page.evaluate((classes) => {
        const root = document.documentElement;
        root.classList.remove("dark", "dark-soft");
        classes.forEach((c) => root.classList.add(c));
      }, theme.classes as string[]);

      // page-enter 等のフェード中の中間色を axe が誤検出しないようアニメーションを止める
      await page.addStyleTag({
        content:
          "*,*::before,*::after{animation:none!important;transition:none!important;opacity:1!important}",
      });

      const results = await new AxeBuilder({ page })
        // プレビュー iframe 内は教材コード（学習者の編集対象）なので対象外
        .exclude('iframe[title^="プレビュー"]')
        .analyze();

      const blocking = results.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious",
      );
      const summary = blocking
        .map(
          (v) =>
            `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} 箇所, 例: ${v.nodes[0]?.target.join(" ")})`,
        )
        .join("\n");
      expect(blocking, `a11y 違反:\n${summary}`).toEqual([]);
    });
  }
}

// ------------------------------------------------------------
// マニュアル切り替え（展開状態）
//
// 上のページ単位の検査は畳んだ状態しか踏まないため、開いたときにだけ現れる
// 一覧を個別に当てる。対象はマニュアル名・進捗率・リンクのロールとフォーカス。
//
// バッジ（ManualGlyph）の頭文字はここでは検査されない。aria-hidden を付けており
// axe が color-contrast の対象から外すため。実測で確認済み（alpha を 1 にして
// 頭文字を沈めても、この検査は緑のままだった）。バッジ地色のコントラストは
// client/src/lib/theme-contrast.test.ts が 10 マニュアル × 3 テーマで見ている。
// ------------------------------------------------------------
for (const theme of THEMES) {
  test(`[${theme.name}] マニュアル切り替えを開いた状態: critical/serious な a11y 違反がない`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.goto("/claude-code/getting-started/why-claude-code", {
      waitUntil: "domcontentloaded",
    });
    await expect(page.locator("h1").first()).toBeVisible({ timeout: 15_000 });

    await page.evaluate((classes) => {
      const root = document.documentElement;
      root.classList.remove("dark", "dark-soft");
      classes.forEach((c) => root.classList.add(c));
    }, theme.classes as string[]);
    await page.addStyleTag({
      content:
        "*,*::before,*::after{animation:none!important;transition:none!important;opacity:1!important}",
    });

    await page.getByRole("button", { name: /マニュアルを切り替え/ }).click();
    const list = page.locator("#manual-switcher-list");
    await expect(list).toBeVisible();
    // 現在のマニュアルはトリガー行が担うので、一覧には残りだけが並ぶ。
    // 件数は navigation.ts から引く（直書きするとマニュアルを増やすたびに落ちる）
    await expect(list.locator("li")).toHaveCount(manuals.length - 1);

    const results = await new AxeBuilder({ page }).include("nav").analyze();
    const blocking = results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    const summary = blocking
      .map(
        (v) =>
          `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} 箇所, 例: ${v.nodes[0]?.target.join(" ")})`,
      )
      .join("\n");
    expect(blocking, `a11y 違反:\n${summary}`).toEqual([]);
  });
}
