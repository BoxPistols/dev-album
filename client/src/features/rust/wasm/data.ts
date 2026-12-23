import { withOutputs } from "../core/records";
import { stepFiles } from "../core/step-files";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";

export const RUNS = withOutputs(SPECS, recorded);

export const FILES = stepFiles(
  import.meta.glob<string>("@tutorials/rust/step-13-wasm/**/*.{rs,toml,csv}", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
  import.meta.glob<string>("@tutorials/rust/step-12-tests/**/*.{rs,toml,csv}", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
);
