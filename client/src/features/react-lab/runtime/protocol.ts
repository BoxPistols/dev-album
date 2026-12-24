import type { Problem } from "@/features/nextjs/core/types";

/** 画面のiframeから届く知らせ */
export type FromPage =
  | { type: "screen"; text: string; html: string }
  | { type: "moved"; url: string; index: number; action: "PUSH" | "REPLACE" | "POP" }
  /** 読み込み直して開く（<a>やフォームの送信） */
  | { type: "leave"; url: string }
  | { type: "reload" }
  | { type: "outside"; url: string }
  | { type: "click"; text: string }
  | { type: "request"; id: string; method: string; url: string; body: string | null }
  | { type: "problem"; problem: Problem };

/** 画面のiframeへ送る知らせ */
export type ToPage =
  | { type: "go"; delta: number }
  | { type: "reply"; id: string; status: number; json: unknown }
  | { type: "offline"; id: string }
  | { type: "look"; css: string };
