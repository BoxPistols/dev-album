import { test, expect } from "@playwright/test";

// API設計・Vue/Nuxt・Goマニュアルの全ページが実際に描画されることを検証するスモークテスト。
// tsc / ビルドでは捕捉できない「描画時の例外」を検出する目的。

const RENDER_ROUTES = [
  "/api",
  "/api/quickstart",
  "/api/basics/what-is-api",
  "/api/basics/http",
  "/api/basics/rest",
  "/api/basics/resources",
  "/api/data-modeling/er-diagram",
  "/api/data-modeling/normalization",
  "/api/data-modeling/design-flow",
  "/api/data-modeling/worked-example",
  "/api/rest-design/http-methods",
  "/api/rest-design/status-codes",
  "/api/rest-design/request-response",
  "/api/rest-design/pagination",
  "/api/rest-design/error-handling",
  "/api/rest-design/caching",
  "/api/rest-design/idempotency",
  "/api/build/rate-limiting",
  "/api/build/webhooks",
  "/api/quality/observability",
  "/api/quality/debugging-tools",
  "/api/collaboration/backend-frontend",
  "/api/collaboration/design-and-api",
  "/api/practice/react",
  "/api/practice/nextjs",
  "/api/practice/vue",
  "/api/practice/nuxt",
  "/api/openapi/what-is-openapi",
  "/api/openapi/document-structure",
  "/api/openapi/schema-components",
  "/api/openapi/swagger-ui",
  "/api/openapi/schema-first",
  "/api/build/mock-server",
  "/api/build/validation",
  "/api/build/auth",
  "/api/build/versioning",
  "/api/quality/contract-testing",
  "/api/quality/linting",
  "/api/quality/security",
  "/api/advanced/beyond-rest",
  "/api/advanced/summary",
  "/vue",
  "/vue/basics/setup",
  "/vue/basics/template-syntax",
  "/vue/basics/reactivity",
  "/vue/basics/components",
  "/vue/basics/props-emits",
  "/vue/composition/script-setup",
  "/vue/composition/computed-watch",
  "/vue/composition/lifecycle",
  "/vue/composition/composables",
  "/vue/composition/provide-inject",
  "/vue/state-routing/router",
  "/vue/state-routing/pinia",
  "/vue/styling/sfc-styling",
  "/vue/nuxt-basics/what-is-nuxt",
  "/vue/nuxt-basics/routing-layouts",
  "/vue/nuxt-basics/data-fetching",
  "/vue/nuxt-server/server-api",
  "/vue/nuxt-server/rendering-modes",
  "/vue/nuxt-server/middleware-plugins",
  "/vue/nuxt-server/deploy",
  "/vue/advanced/latest-features",
  "/go",
  "/go/basics/setup",
  "/go/basics/syntax",
  "/go/basics/functions",
  "/go/basics/collections",
  "/go/types/structs-methods",
  "/go/types/interfaces",
  "/go/types/generics",
  "/go/types/errors",
  "/go/concurrency/fetch",
  "/go/concurrency/goroutines-channels",
  "/go/concurrency/context-sync",
  "/go/practice/modules-tooling",
  "/go/practice/testing",
  "/go/practice/http-server",
  "/go/practice/notify",
  "/go/practice/discover",
  "/rust",
  "/rust/ownership/move",
  "/rust/ownership/borrow",
  "/rust/model/setup",
  "/rust/model/split",
  "/rust/model/struct",
  "/rust/errors/option",
  "/rust/errors/result",
  "/rust/errors/file",
  "/rust/summary/totals",
  "/rust/summary/recurring",
  "/rust/summary/tests",
  "/rust/web/wasm",
  "/rust/web/page",
  "/rust/web/publish",
  "/rust/web/raises",
  "/laravel-rust",
  "/laravel-rust/build/hello-world",
  "/laravel-rust/build/customers",
  "/security",
  "/security/intro/overview",
  "/security/intro/law-ethics",
  "/security/basics/http-session",
  "/security/basics/origin-site",
  "/security/injection/sql-injection",
  "/security/injection/xss",
  "/security/injection/os-command",
  "/security/access/idor",
  "/security/access/path-traversal",
  "/security/access/csrf",
  "/security/access/ssrf",
  "/security/auth/session",
  "/security/auth/jwt",
  "/security/auth/passwords",
  "/security/ops/supply-chain",
  "/security/ops/ai-agents",
  "/security/ops/logging-errors",
  "/security/ops/lifecycle",
  "/p5js",
  "/p5js/basics/first-sketch",
  "/p5js/basics/shapes-color",
  "/p5js/basics/motion-interaction",
  "/p5js/basics/loops-patterns",
  "/p5js/basics/transform",
  "/p5js/math/functions-easing",
  "/p5js/math/trigonometry",
  "/p5js/math/vectors-forces",
  "/p5js/random/randomness",
  "/p5js/random/noise",
  "/p5js/random/particles",
  "/p5js/media/image-pixels",
  "/p5js/media/typography",
  "/p5js/media/camera",
  "/p5js/media/sound",
  "/p5js/systems/fractals",
  "/p5js/systems/lsystem-automata",
  "/p5js/systems/composition",
  "/p5js/three-d/webgl-basics",
  "/p5js/three-d/shaders",
  "/p5js/game/game-loop",
  "/p5js/game/game-polish",
  "/p5js/lab/falling-bodies",
  "/p5js/lab/fluids",
  "/p5js/lab/seismic",
  "/p5js/lab/acoustics",
  "/p5js/publish/export",
  "/p5js/publish/share",
];

test("API / Vue・Nuxt マニュアルの全ページが例外なく描画される", async ({ page }) => {
  // 60 ルート以上を巡回するため全体タイムアウトを拡張
  test.setTimeout(240_000);

  const pageErrors: string[] = [];
  // チャレンジの空欄（___）が残ったスケッチは、埋める前は実行時エラーになるのが正常
  // （プレビューは案内文を出す）。描画のタイミングで拾ったり拾わなかったりするので、明示的に除く
  page.on("pageerror", (err) => {
    if (/\b___\b/.test(err.message)) return;
    pageErrors.push(err.message);
  });

  for (const route of RENDER_ROUTES) {
    pageErrors.length = 0;
    // networkidle は dev サーバーのオンデマンド変換で永久に収束しないことがあるため、
    // DOM 到達 + 要素ベースの待機（h1 表示）に置き換える
    await page.goto(route, { waitUntil: "domcontentloaded" });

    // h1 が存在し、空でないテキストを持つこと（＝コンポーネントが描画された）
    const h1 = page.locator("h1").first();
    await expect(h1, `h1 が見つからない: ${route}`).toBeVisible({
      timeout: 15_000,
    });
    const text = (await h1.textContent())?.trim() ?? "";
    expect(text.length, `h1 が空: ${route}`).toBeGreaterThan(0);

    // 描画時に未捕捉例外が出ていないこと
    expect(
      pageErrors,
      `描画時に例外: ${route} -> ${pageErrors.join(" | ")}`,
    ).toEqual([]);
  }
});

// データモデリング各ページの mermaid ER図が実際に SVG として描画されること
const MERMAID_ROUTES = [
  "/api/data-modeling/er-diagram",
  "/api/data-modeling/normalization",
  "/api/data-modeling/design-flow",
  "/api/data-modeling/worked-example",
  // Vue/Nuxt の概念図
  "/vue/basics/reactivity",
  "/vue/composition/lifecycle",
  "/vue/nuxt-basics/data-fetching",
  "/vue/nuxt-server/rendering-modes",
  "/vue/nuxt-server/server-api",
  "/vue/state-routing/pinia",
  // API マニュアルの概念図（シーケンス図・フローチャート）
  "/api/build/auth",
  "/api/build/webhooks",
  "/api/rest-design/idempotency",
  "/api/build/rate-limiting",
  "/api/rest-design/status-codes",
  "/api/quality/contract-testing",
  // Git マニュアルの gitGraph
  "/git/workflow/branch",
  // Vue/Nuxt の追加概念図
  "/vue/basics/components",
  "/vue/basics/props-emits",
  "/vue/composition/computed-watch",
  "/vue/composition/composables",
  "/vue/composition/provide-inject",
  "/vue/state-routing/router",
  "/vue/nuxt-basics/what-is-nuxt",
  "/vue/nuxt-basics/routing-layouts",
  "/vue/nuxt-server/middleware-plugins",
  "/vue/nuxt-server/deploy",
  "/vue/advanced/latest-features",
];

test("mermaid ER図が実際の SVG として可視化される", async ({ page }) => {
  // 20 ルート以上 × mermaid レンダリング待ちのため全体タイムアウトを拡張
  test.setTimeout(300_000);

  for (const route of MERMAID_ROUTES) {
    // networkidle は収束が不安定なため、SVG 出現の明示的待機に置き換える
    await page.goto(route, { waitUntil: "domcontentloaded" });
    // MermaidDiagram が生成した SVG が DOM に存在し、表示されていること
    const svg = page.locator(".mermaid-svg svg").first();
    await expect(svg, `mermaid SVG が描画されない: ${route}`).toBeVisible({
      timeout: 15_000,
    });
    // SVG 内にエンティティ名（テキスト）が含まれること（空の図でないこと）
    const svgText = (await svg.textContent())?.trim() ?? "";
    expect(svgText.length, `mermaid SVG が空: ${route}`).toBeGreaterThan(0);
  }
});
