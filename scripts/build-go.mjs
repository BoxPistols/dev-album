// 更新チェッカーの見本のwasmを作り、元にしたGoのコードの値を残す。値が古いとgo.test.tsが落ちる。
// 使い方: pnpm build:go（Goが要る。https://go.dev/dl/ ）
import { execFileSync } from "node:child_process";
import { chmodSync, copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { DEMO_FILES, wasmInput } from "../client/src/features/go/core/record-input.ts";

const ROOT = resolve(import.meta.dirname, "..");
const TUTORIALS = join(ROOT, "tutorials/go");
const WEB = join(TUTORIALS, "demo/web");
// 誰が作っても同じ中身になるように、Goのバージョンを決めておく
const env = { ...process.env, GOTOOLCHAIN: "go1.27.5", GOOS: "js", GOARCH: "wasm" };

const dir = mkdtempSync(join(tmpdir(), "koshin-demo-"));
try {
  for (const file of DEMO_FILES) copyFileSync(join(TUTORIALS, file), join(dir, basename(file)));
  const out = join(WEB, "koshin.wasm");
  // -s -w: デバッグ用の情報を外す。-trimpathと空のbuildid: 作った場所で中身が変わらないようにする
  const argv = ["build", "-trimpath", "-ldflags=-s -w -buildid=", "-o", out, "."];
  execFileSync("go", argv, { cwd: dir, env, stdio: "inherit" });
  const goroot = execFileSync("go", ["env", "GOROOT"], { cwd: dir, env, encoding: "utf8" }).trim();
  rmSync(join(WEB, "wasm_exec.js"), { force: true });
  copyFileSync(join(goroot, "lib/wasm/wasm_exec.js"), join(WEB, "wasm_exec.js"));
  for (const name of ["koshin.wasm", "wasm_exec.js"]) chmodSync(join(WEB, name), 0o644);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
writeFileSync(
  join(ROOT, "client/src/features/go/core/wasm-input.json"),
  `${JSON.stringify({ input: wasmInput(TUTORIALS) })}\n`,
);
