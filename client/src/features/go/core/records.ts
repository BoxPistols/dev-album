// Goのコード例を、goコマンドの記録に結びつける。
import {
  withResults as attach,
  type RecordedFile as Recorded,
  type RunSpec as BaseSpec,
} from "@/features/course/core/records";

export { withOutputs } from "@/features/course/core/records";
export type { Patch, Run, Snippet } from "@/features/course/core/records";

export interface RunSpec extends BaseSpec {
  /** 練習用のサイト（tutorials/go/practice）を開いてから動かす。falseなら、閉じた状態で動かす */
  practice?: boolean;
  /** 1回動かし、このサイトに記事を足してから、もう1回動かす。残すのは2回目の結果 */
  thenPost?: string;
  /** 動き続けるプログラムを、この秒数でCtrl+Cにあたる合図を送って止める */
  stopAfter?: number;
}

export interface RecordedFile extends Recorded {
  /** 記録に使ったGoのバージョン */
  go: string;
}

/** コード例に、記録した結果を結びつける */
export const withResults = <Id extends string>(
  sources: Record<Id, string>,
  recorded: RecordedFile,
) =>
  attach(sources, recorded, {
    language: "go",
    name: `Go（go ${recorded.go}）`,
    // Go Playgroundは、コードを入れたURLを作れない
    playground: () => ({
      href: "https://go.dev/play/",
      label: "Go Playgroundを開く（コードを写して書き換える）",
    }),
  });
