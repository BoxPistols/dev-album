// 明細アプリのwasmを作り、元にしたRustのコードの値を残す。値が古いとrust.test.tsが落ちる。
// 使い方: pnpm build:rust（wasm-packが要る。https://github.com/wasm-bindgen/wasm-pack ）
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { wasmInput } from "../client/src/features/rust/core/record-input.ts";

const ROOT = resolve(import.meta.dirname, "..");
const TUTORIALS = join(ROOT, "tutorials/rust");

execFileSync("wasm-pack", ["build", "--target", "web", "--out-dir", "docs/pkg", "--no-gitignore"], {
  cwd: join(TUTORIALS, "meisai"),
  stdio: "inherit",
});
writeFileSync(
  join(ROOT, "client/src/features/rust/core/wasm-input.json"),
  `${JSON.stringify({ input: wasmInput(TUTORIALS) })}\n`,
);
