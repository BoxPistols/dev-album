// Rustで書いた明細アプリ（tutorials/rust/meisai）を呼ぶ。
// docs/pkgは`pnpm build:rust`で作る。
import { useEffect, useMemo, useState } from "react";
import init, {
  analyze as analyzeInRust,
} from "@tutorials/rust/meisai/docs/pkg/meisai.js";

export interface Total {
  name: string;
  yen: number;
}

/** src/lib.rsのReport */
export interface Report {
  count: number;
  /** 読めずに飛ばした行の番号 */
  skipped: number[];
  recurring: { shop: string; yen: number; months: number }[];
  raises: { shop: string; before: number; after: number; since: string }[];
  months: Total[];
  shops: Total[];
}

/** 明細を集計する。明細を読めなければ、Rustが返した理由がErrorで投げられる */
export function analyze(text: string): Report {
  return JSON.parse(analyzeInRust(text)) as Report;
}

export type ReportResult =
  | { ok: true; report: Report }
  | { ok: false; message: string };

/** 渡した明細を、Rustで集計した結果。wasmを読み込むまではnull */
export function useReport(text: string): ReportResult | null {
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  useEffect(() => {
    init().then(
      () => setState("ready"),
      () => setState("failed"),
    );
  }, []);
  return useMemo(() => {
    if (state === "loading") return null;
    if (state === "failed") {
      return {
        ok: false,
        message: "プログラムを読み込めませんでした。ページを開き直してください",
      };
    }
    try {
      return { ok: true, report: analyze(text) };
    } catch (error) {
      return { ok: false, message: (error as Error).message };
    }
  }, [state, text]);
}

/** カードの明細はShift_JISのことが多い。UTF-8として読めなければShift_JISで読む */
export function decodeCsv(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("shift_jis").decode(bytes);
  }
}
