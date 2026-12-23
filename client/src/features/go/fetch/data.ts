import practiceSource from "@tutorials/go/practice/main.go?raw";
import { withOutputs } from "../core/records";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";

export const RUNS = withOutputs(SPECS, recorded);

/** 練習用のサイトを動かしたときに出る行。動き続けるので、記録ではなくコードから取る */
export const PRACTICE_START = [
  ...practiceSource.matchAll(/fmt\.Println\("(.+)"\)/g),
]
  .map(([, line]) => line)
  .join("\n");
