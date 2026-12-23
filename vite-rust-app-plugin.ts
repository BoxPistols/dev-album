import { readFileSync, readdirSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import type { Plugin } from "vite";

/** Rustの講座で読者が公開する画面。講座のコードと同じファイルを、そのまま配る */
const DOCS = resolve(import.meta.dirname, "tutorials/rust/meisai/docs");
const BASE = "apps/meisai";

const CONTENT_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".wasm": "application/wasm",
};

/** 配るファイル。TypeScriptの型とpackage.jsonは画面が使わないので外す */
function listFiles(): string[] {
  return readdirSync(DOCS, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && extname(entry.name) in CONTENT_TYPES)
    .map((entry) => relative(DOCS, join(entry.parentPath, entry.name)));
}

export function rustAppPlugin(): Plugin {
  return {
    name: "rust-app",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url?.split("?")[0] ?? "";
        const file = listFiles().find((name) => path === `/${BASE}/${name}`);
        if (!file) return next();
        res.setHeader("Content-Type", CONTENT_TYPES[extname(file)]);
        res.end(readFileSync(join(DOCS, file)));
      });
    },
    generateBundle() {
      for (const file of listFiles()) {
        this.emitFile({
          type: "asset",
          fileName: `${BASE}/${file}`,
          source: readFileSync(join(DOCS, file)),
        });
      }
    },
  };
}
