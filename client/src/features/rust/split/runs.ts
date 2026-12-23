import type { RunSpec } from "../core/records";

export const RUNS = {
  comma: {
    step: "step-05-split",
    cmd: "cargo run",
    patch: [
      { file: "src/main.rs", from: "mod csv;\n\n", to: "" },
      {
        file: "src/main.rs",
        from: "csv::split_line(line)",
        to: "line.split(',').collect::<Vec<_>>()",
      },
    ],
  },
  quoted: { step: "step-05-split", cmd: "cargo run" },
} satisfies Record<string, RunSpec>;
