import text from "@tutorials/rust/meisai/docs/sample.csv?raw";
import type { SourceFile } from "../core/meisai";

/** 最初に出しておく、架空の明細。結果はsample-result.jsonにある */
export const SAMPLE_FILE: SourceFile = { name: "サンプルの明細", text };
