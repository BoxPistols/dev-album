import type { RunSpec } from "../core/records";

export const RUNS = {
  order: { step: "step-11-context-sync", cmd: "go run .", practice: true },
  silent: {
    step: "step-11-context-sync",
    cmd: "go run .",
    practice: true,
    patch: [
      {
        file: "sites.txt",
        from: "http://localhost:9000/library.xml みなみ図書館",
        to: "http://localhost:9000/library.xml みなみ図書館\nhttp://localhost:9000/silent.xml 返事の無いサイト",
      },
    ],
  },
} satisfies Record<string, RunSpec>;
