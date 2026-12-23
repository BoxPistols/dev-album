// Rustで書いた明細アプリ（tutorials/rust/meisai）を呼ぶ。
// docs/pkgは`pnpm build:rust`で作る。
import { useEffect, useMemo, useState } from "react";
import init, { Meisai } from "@tutorials/rust/meisai/docs/pkg/meisai.js";

/** 明細の1行。src/csv.rsのRowにあたる */
export interface Row {
  /** 2026-10の形 */
  month: string;
  shop: string;
  yen: number;
}

export interface Total {
  name: string;
  yen: number;
}

/** src/lib.rsのReport */
export interface Report {
  count: number;
  recurring: { shop: string; yen: number; months: number }[];
  raises: { shop: string; before: number; after: number; since: string }[];
  months: Total[];
  shops: Total[];
}

export interface SourceFile {
  name: string;
  text: string;
}

/** 明細を1つ足したときの結果 */
export interface FileNote {
  name: string;
  /** 読めずに飛ばした行の番号 */
  skipped: number[];
  /** 明細を読めなかった理由 */
  message?: string;
}

/** 明細をすべて足して集計する。読めない明細は飛ばし、理由をnotesに残す */
export function analyzeFiles(files: SourceFile[]): {
  report: Report;
  notes: FileNote[];
} {
  const meisai = new Meisai();
  try {
    const notes = files.map(({ name, text }): FileNote => {
      try {
        return { name, skipped: [...meisai.add(text)] };
      } catch (error) {
        return { name, skipped: [], message: (error as Error).message };
      }
    });
    return { report: JSON.parse(meisai.report()) as Report, notes };
  } finally {
    // Rustの側に残る明細を、すぐに片付ける
    meisai.free();
  }
}

export type SingleReport = Report & Pick<FileNote, "skipped">;

/** 明細を1つ集計する。読めなければ、Rustが返した理由を投げる */
export function analyze(text: string): SingleReport {
  const { report, notes } = analyzeFiles([{ name: "", text }]);
  const [{ skipped, message }] = notes;
  if (message !== undefined) throw new Error(message);
  return { ...report, skipped };
}

export const formatYen = (value: number) =>
  `${value.toLocaleString("ja-JP")}円`;

export const LOADING = "読み込んでいます";
export const LOAD_FAILED =
  "プログラムを読み込めませんでした。ページを開き直してください";

/** wasmを読み込む。readyになってから、上の関数を呼ぶ */
export function useMeisai(): "loading" | "ready" | "failed" {
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  useEffect(() => {
    init().then(
      () => setState("ready"),
      () => setState("failed"),
    );
  }, []);
  return state;
}

export type ReportResult =
  { ok: true; report: SingleReport } | { ok: false; message: string };

/** 渡した明細を、Rustで集計した結果。wasmを読み込むまではnull */
export function useReport(text: string): ReportResult | null {
  const state = useMeisai();
  return useMemo(() => {
    if (state === "loading") return null;
    if (state === "failed") return { ok: false, message: LOAD_FAILED };
    try {
      return { ok: true, report: analyze(text) };
    } catch (error) {
      return { ok: false, message: (error as Error).message };
    }
  }, [state, text]);
}

/** カードの明細には、Shift_JISのものがある。UTF-8として読めなければShift_JISで読む */
export function decodeCsv(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("shift_jis").decode(bytes);
  }
}
