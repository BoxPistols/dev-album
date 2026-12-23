import type { RunSpec } from "../core/records";

/** ブラウザで動く形を作るコマンド。あとのページでも使う */
export const BUILD =
  "wasm-pack build --target web --out-dir docs/pkg --no-gitignore";

export const RUNS = {
  terminal: { step: "step-13-wasm", cmd: "cargo run -- sample.csv" },
  build: { step: "step-13-wasm", cmd: BUILD },
} satisfies Record<string, RunSpec>;
