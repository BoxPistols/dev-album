import type { RunSpec } from "../core/records";

export const RUNS = {
  version: { step: "step-04-setup", cmd: "cargo --version" },
  create: { step: "step-04-setup", cmd: "cargo new meisai" },
  // cargo newが作ったままのコードを動かす
  hello: {
    step: "step-04-setup",
    cmd: "cargo run",
    cargoStatus: true,
    patch: [
      {
        file: "src/main.rs",
        from: `    let shop = "動画見放題";
    let yen = 1290;
    println!("{shop}は1年で{}円", yen * 12);
`,
        to: `    println!("Hello, world!");
`,
      },
    ],
  },
  year: { step: "step-04-setup", cmd: "cargo run" },
} satisfies Record<string, RunSpec>;
