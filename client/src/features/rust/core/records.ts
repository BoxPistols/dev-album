// Rustのコード例を、rustcの記録に結びつける。
import {
  withResults as attach,
  type RecordedFile as Recorded,
  type RunSpec as BaseSpec,
} from "@/features/course/core/records";

export { withOutputs } from "@/features/course/core/records";
export type { Patch, Snippet } from "@/features/course/core/records";

export interface RunSpec extends BaseSpec {
  /** cargoの進み具合の表示（CompilingやFinishedの行）を残す */
  cargoStatus?: boolean;
}

export interface RecordedFile extends Recorded {
  /** 記録に使ったrustcのバージョン */
  rustc: string;
}

/** コード例に、記録した結果を結びつける */
export const withResults = <Id extends string>(
  sources: Record<Id, string>,
  recorded: RecordedFile,
) =>
  attach(sources, recorded, {
    language: "rust",
    name: `Rustのコンパイラー（rustc ${recorded.rustc}）`,
    playground: (source) => ({
      href: playgroundUrl(source),
      label: "Rust Playgroundで自由に書き換える",
    }),
  });

/** 公式のRust Playgroundを、コードを入れた状態で開くURL */
export function playgroundUrl(source: string): string {
  const query = new URLSearchParams({
    version: "stable",
    mode: "debug",
    edition: "2024",
    code: source,
  });
  return `https://play.rust-lang.org/?${query}`;
}
