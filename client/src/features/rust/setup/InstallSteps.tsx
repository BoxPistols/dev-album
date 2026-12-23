import { CircleCheck, Download, Puzzle, Wrench } from "lucide-react";
import OsSteps, {
  type OsGuides,
  type OsStep,
} from "@/features/course/ui/OsSteps";
import { Code } from "@/features/course/ui/parts";
import { RUNS } from "./data";

const TOOLS = (
  <>
    <Code>rustup</Code>
    は、Rustを入れて新しく保つための、公式の道具です。コンパイラーの
    <Code>rustc</Code>と、npmにあたる<Code>cargo</Code>が入ります。
  </>
);

const CHECK: OsStep = {
  icon: CircleCheck,
  title: "入ったことを確かめる",
  text: (
    <p>
      ターミナルを開き直してから打ちます。番号と日付は、下の例より新しいことがあります。前から入れてあって古いときは、
      <Code>rustup update</Code>で新しくします。
    </p>
  ),
  run: RUNS.version,
};

const EDITOR: OsStep = {
  icon: Puzzle,
  title: "エディタの準備をする",
  text: (
    <p>
      VS Codeの拡張機能の画面で<Code>rust-analyzer</Code>
      を検索して入れます。TypeScriptのファイルと同じように型の表示や補完が使え、保存するたびにエラーの場所と理由が出ます。
    </p>
  ),
};

const STEPS: OsGuides = {
  mac: {
    label: "Macの手順",
    steps: [
      {
        icon: Wrench,
        title: "リンカーを入れる",
        text: (
          <>
            <p>
              リンカーは、コンパイルの結果を1つのプログラムにまとめる道具です。確認の画面が開いたら、インストールを選び、使用許諾に同意して、終わるまで待ちます。もう入っていると表示されたら、次へ進みます。
            </p>
            <p>
              LinuxとWSLでは、代わりにCコンパイラーを入れます。Ubuntuなら
              <Code>sudo apt update && sudo apt install build-essential</Code>
              です。
            </p>
          </>
        ),
        run: { cmd: "xcode-select --install" },
      },
      {
        icon: Download,
        title: "Rustのインストーラーを動かす",
        text: (
          <p>
            {TOOLS}
            英語の選択肢が出たら、Enterを押して標準のまま進めます。
            <Code>Rust is installed now. Great!</Code>と出たら終わりです。
          </p>
        ),
        run: {
          cmd: "curl --proto '=https' --tlsv1.2 https://sh.rustup.rs -sSf | sh",
        },
      },
      CHECK,
      EDITOR,
    ],
  },
  windows: {
    label: "Windowsの手順",
    steps: [
      {
        icon: Download,
        title: "Rustのインストーラーを動かす",
        text: (
          <p>
            <a
              href="https://rustup.rs"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline underline-offset-2"
            >
              rustup.rs
            </a>
            から<Code>rustup-init.exe</Code>
            をダウンロードして、実行します。{TOOLS}
          </p>
        ),
      },
      {
        icon: Wrench,
        title: "C++のツールを入れる",
        text: (
          <>
            <p>
              コンパイルの仕上げに、Visual
              StudioのC++のツールを使います。まだ無ければ、入れ方を英語で尋ねられるので、案内に従って入れます。容量が大きく、時間もかかります。
            </p>
            <p>
              自動で入るVisual Studio
              Communityは、個人・学習・オープンソースの用途では無料です。会社の仕事で使うときは、条件を所属先に確かめます。
            </p>
            <p>
              続く選択肢は、Enterを押して標準のまま進めます。
              <Code>Rust is installed now. Great!</Code>と出たら終わりです。
            </p>
          </>
        ),
      },
      CHECK,
      EDITOR,
    ],
  },
};

/** Rustを入れる手順。選んだOSの分だけを出す */
export default function InstallSteps() {
  return <OsSteps guides={STEPS} />;
}
