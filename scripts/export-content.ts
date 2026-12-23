// navigation.tsの全ページを描画し、本文をMarkdownとしてdist/publicに書き出す。
// あわせてllms.txt（目次）と、分野ごとに全文をまとめたファイルを作る。
// 使い方: `vite build`のあとに`tsx scripts/export-content.ts`（`pnpm build:client`が続けて呼ぶ）
// 仕様: specs/content-export.md
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { JSDOM } from "jsdom";
import react from "@vitejs/plugin-react";
import { createServer, type Plugin } from "vite";
import { installBrowserGlobals } from "./lib/browser-globals";
import {
  manualBundleFileOf,
  markdownFileOf,
  renderFrontmatter,
  renderLlmsTxt,
  renderManualBundle,
} from "../client/src/export/catalog";
import { htmlToMarkdownBlocks, joinMarkdownBlocks } from "../client/src/export/html-to-markdown";
import { mergeOsVariants } from "../client/src/export/variant";
import type { RenderedPage } from "../client/src/export/entry";
import { findMarkdownProblems } from "../client/src/export/markdown-lint";
import { manuals, pages } from "../client/src/lib/navigation";
import { SITE_ORIGIN } from "../client/src/lib/seo";

const root = resolve(import.meta.dirname, "..");
const srcDir = join(root, "client/src");
const stubDir = join(srcDir, "export/stubs");
const outDir = join(root, "dist/public");

/**
 * `client/src/export/stubs`に同じ相対パスのファイルがある部品を、そちらに差し替える。
 * 対象は、描画結果から本文を戻せない部品（回答するまで正解を出さないQuizなど）と、
 * 本文でない部品（ナビゲーションなど）。一覧を別に持たず、ファイルの有無で決める。
 */
function stubPlugin(): Plugin {
  return {
    name: "content-export-stubs",
    enforce: "pre",
    async resolveId(source, importer, options) {
      // 置き換え側から元の部品を読めるようにする（言語の推定など、元の関数を使うため）
      if (!importer || importer.startsWith(stubDir)) return null;
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (!resolved) return null;
      const id = resolved.id.split("?")[0];
      if (!id.startsWith(`${srcDir}/`) || id.startsWith(stubDir)) return null;
      const stub = join(stubDir, relative(srcDir, id));
      return existsSync(stub) ? stub : null;
    },
  };
}

interface Failure {
  path: string;
  reason: string;
}

async function main(): Promise<void> {
  if (!existsSync(join(outDir, "index.html"))) {
    throw new Error(`${outDir}/index.htmlが無い。先に「vite build」を実行する`);
  }
  const started = Date.now();
  // Reactを本番用の実装で動かす。開発用は描画のたびに検査をするので、全ページを描くと遅い
  process.env.NODE_ENV = "production";
  installBrowserGlobals(SITE_ORIGIN);

  // vite.config.tsは読まない。PWAやAPIのプラグインは描画に要らず、読むと起動が遅くなる
  const server = await createServer({
    configFile: false,
    mode: "production",
    root: join(root, "client"),
    plugins: [stubPlugin(), react()],
    resolve: {
      alias: {
        "@": srcDir,
        "@shared": join(root, "shared"),
        "@tutorials": join(root, "tutorials"),
      },
    },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    appType: "custom",
    logLevel: "error",
    optimizeDeps: { noDiscovery: true, include: [] },
  });

  // 描画中のReactの警告（keyの重複など）は書き出しの成否に関係しない。
  // 数百ページぶん流れると失敗の一覧が埋もれるので、件数だけ数える
  const originalError = console.error;
  const originalWarn = console.warn;
  let warnings = 0;
  console.error = console.warn = () => {
    warnings++;
  };

  const exportedOn = new Date().toISOString().slice(0, 10);
  const bodies = new Map<string, string>();
  const failures: Failure[] = [];
  let osPages = 0;
  try {
    const entry = (await server.ssrLoadModule("/src/export/entry.tsx")) as {
      renderPage: (path: string) => Promise<RenderedPage>;
    };
    // ページごとにwindowを作ると遅いので、文書を1つ作って使い回す
    const holder = new JSDOM("<!doctype html><html><body></body></html>").window.document.createElement("div");
    const blocksOf = (html: string, path: string) => {
      holder.innerHTML = html;
      const main = holder.querySelector("main");
      if (!main) throw new Error("描画結果に<main>が無い");
      return htmlToMarkdownBlocks(main, { baseUrl: `${SITE_ORIGIN}${path}` });
    };
    for (const page of pages) {
      try {
        const rendered = await entry.renderPage(page.path);
        const mac = blocksOf(rendered.mac, page.path);
        const blocks =
          rendered.windows === undefined ? mac : mergeOsVariants(mac, blocksOf(rendered.windows, page.path));
        if (rendered.windows !== undefined) osPages++;
        const body = joinMarkdownBlocks(blocks);
        const problems = findMarkdownProblems(body);
        if (problems.length > 0) throw new Error(problems.join(" / "));
        bodies.set(page.path, body);
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        failures.push({ path: page.path, reason: reason.split("\n")[0] });
      }
    }
  } finally {
    console.error = originalError;
    console.warn = originalWarn;
    await server.close();
  }

  // 描画できないページを空のまま配らない。1件でもあれば何も書かずに落とす
  if (failures.length > 0) {
    console.error(`[content-export] ${failures.length}ページを書き出せなかった`);
    for (const failure of failures) console.error(`  ${failure.path}: ${failure.reason}`);
    process.exit(1);
  }

  const write = (file: string, content: string) => {
    const target = join(outDir, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  };
  for (const page of pages) {
    write(markdownFileOf(page.path), `${renderFrontmatter(page, exportedOn)}\n${bodies.get(page.path)}`);
  }
  write("llms.txt", renderLlmsTxt());
  for (const manual of manuals) {
    if (!pages.some((p) => p.manualId === manual.id)) continue;
    write(manualBundleFileOf(manual.id), renderManualBundle(manual.id, bodies));
  }
  console.log(
    `[content-export] ${pages.length}ページをMarkdownに書き出した（うちOSで出し分けるページ${osPages}件、${Date.now() - started}ms、描画中の警告${warnings}件）`,
  );
}

await main();
