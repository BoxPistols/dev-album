import { resolve } from "node:path";
import { build } from "esbuild";
import type { Plugin } from "vite";

const SUFFIX = "?iife";

/**
 * `import code from "./entry.ts?iife"`で、ファイルを1つのスクリプトにまとめた文字列を受け取れるようにする。
 * iframeやWorkerの中で動かすコードを、ほかのソースと同じTypeScriptで書き、テストもできるようにするため。
 */
type CacheKeyOf = (context: { id: string }) => false | undefined;

export function inlineScriptPlugin(): Plugin & {
  configureVitest: (context: { defineCacheKeyGenerator: (of: CacheKeyOf) => void }) => void;
} {
  return {
    name: "inline-script",
    enforce: "pre",
    /** vitestは、入口のファイルが同じなら前にまとめた結果を使う。中で読み込むファイルの変更が効くように、残さない */
    configureVitest({ defineCacheKeyGenerator }) {
      defineCacheKeyGenerator(({ id }) => (id.endsWith(SUFFIX) ? false : undefined));
    },
    async load(id) {
      if (!id.endsWith(SUFFIX)) return null;
      const entry = id.slice(0, -SUFFIX.length);
      const { outputFiles, metafile } = await build({
        entryPoints: [entry],
        write: false,
        bundle: true,
        minify: true,
        // エラーの名前（class LabErrorなど）を、短くした名前に変えない
        keepNames: true,
        format: "iife",
        target: "es2022",
        charset: "utf8",
        metafile: true,
      });
      // 中で読み込むファイルを変えたときも、開発サーバーが作り直す
      for (const file of Object.keys(metafile.inputs)) this.addWatchFile(resolve(file));
      return `export default ${JSON.stringify(outputFiles[0].text)};`;
    },
  };
}
