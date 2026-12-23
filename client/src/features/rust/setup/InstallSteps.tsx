import type { ReactNode } from "react";
import {
  CircleCheck,
  Download,
  Puzzle,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import OSToggle from "@/components/OSToggle";
import { useOS } from "@/contexts/OSContext";
import { Code } from "@/features/course/ui/parts";
import Terminal from "@/features/course/ui/Terminal";
import { RUNS } from "./data";

interface Step {
  icon: LucideIcon;
  title: string;
  text: ReactNode;
  run?: { cmd: string; output?: string };
}

const TOOLS = (
  <>
    <Code>rustup</Code>
    は、Rustを入れて新しく保つための、公式の道具です。コンパイラーの
    <Code>rustc</Code>と、npmにあたる<Code>cargo</Code>が入ります。
  </>
);

const CHECK: Step = {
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

const EDITOR: Step = {
  icon: Puzzle,
  title: "エディタの準備をする",
  text: (
    <p>
      VS Codeの拡張機能の画面で<Code>rust-analyzer</Code>
      を検索して入れます。TypeScriptのファイルと同じように型の表示や補完が使え、保存するたびにエラーの場所と理由が出ます。
    </p>
  ),
};

const STEPS: Record<"mac" | "windows", { label: string; steps: Step[] }> = {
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
  const { selectedOS } = useOS();
  const { label, steps } = STEPS[selectedOS];
  return (
    <div className="not-prose space-y-3">
      <OSToggle />
      <p role="status" className="text-sm font-bold text-foreground">
        {label}
      </p>
      <ol className="space-y-3">
        {steps.map(({ icon: Icon, title, text, run }, i) => (
          <li
            key={title}
            className="space-y-3 rounded-xl border border-border bg-card p-4"
          >
            <h3 className="flex items-center gap-2 text-base font-bold text-foreground">
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-full border border-primary text-sm tabular-nums text-primary"
              >
                {i + 1}
              </span>
              <Icon
                size={18}
                aria-hidden="true"
                className="shrink-0 text-primary"
              />
              {title}
            </h3>
            <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
              {text}
            </div>
            {run && <Terminal run={run} />}
          </li>
        ))}
      </ol>
    </div>
  );
}
