import type { RunSpec } from "../core/records";

export const RUNS = {
  terminal: { step: "step-13-wasm", cmd: "cargo run -- sample.csv" },
  build: {
    step: "step-13-wasm",
    cmd: "wasm-pack build --target web --out-dir docs/pkg --no-gitignore",
  },
} satisfies Record<string, RunSpec>;
