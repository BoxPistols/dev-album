import { readFileSync, readdirSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import type { Plugin } from "vite";

/**
 * 講座で読者が作るアプリの画面。講座のコードと同じファイルを、そのまま配る。
 * 同じ名前のファイルが2つのフォルダにあるときは、後ろのものを使う。
 */
const APPS: Record<string, string[]> = {
  "apps/meisai": ["tutorials/rust/meisai/docs"],
  // ブラウザからはほかのサイトを読めないので、通信のところだけを見本用に替える
  "apps/koshin": ["tutorials/go/koshin/web", "tutorials/go/demo/web"],
};

const CONTENT_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".wasm": "application/wasm",
};

/** 配る場所と、元のファイル。TypeScriptの型とpackage.jsonは画面が使わないので外す */
function listFiles(): Map<string, string> {
  const files = new Map<string, string>();
  for (const [base, folders] of Object.entries(APPS)) {
    for (const folder of folders) {
      const dir = resolve(import.meta.dirname, folder);
      for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
        if (!entry.isFile() || !(extname(entry.name) in CONTENT_TYPES)) continue;
        const file = join(entry.parentPath, entry.name);
        files.set(`${base}/${relative(dir, file)}`, file);
      }
    }
  }
  return files;
}

export function courseAppsPlugin(): Plugin {
  return {
    name: "course-apps",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const file = listFiles().get(req.url?.split("?")[0].slice(1) ?? "");
        if (!file) return next();
        res.setHeader("Content-Type", CONTENT_TYPES[extname(file)]);
        res.end(readFileSync(file));
      });
    },
    generateBundle() {
      for (const [fileName, file] of listFiles()) {
        this.emitFile({ type: "asset", fileName, source: readFileSync(file) });
      }
    },
  };
}
