import {
  FileCode,
  FileCog,
  FileLock2,
  FileX2,
  FolderCog,
  type LucideIcon,
} from "lucide-react";

export interface ProjectFile {
  /** meisaiフォルダからのパス。フォルダは/で終える */
  name: string;
  icon: LucideIcon;
  /** npmのプロジェクトで、同じ役割のもの */
  npm?: string;
  text: string;
  /** cargo newではなく、最初のcargo runでできる */
  madeByRun?: true;
}

export const PROJECT_FILES: ProjectFile[] = [
  {
    name: "Cargo.toml",
    icon: FileCog,
    npm: "package.json",
    text: "プロジェクトの名前と、使うライブラリを書く。",
  },
  {
    name: "src/main.rs",
    icon: FileCode,
    text: "cargo runで動くプログラム。アプリのコードは、srcの中に書く。",
  },
  {
    name: ".gitignore",
    icon: FileX2,
    text: "Gitに入れないものの一覧。最初から/targetと書いてある。",
  },
  {
    name: "Cargo.lock",
    icon: FileLock2,
    npm: "package-lock.json",
    text: "使うライブラリの正確なバージョン。cargoが書くので、手では直さない。",
    madeByRun: true,
  },
  {
    name: "target/",
    icon: FolderCog,
    npm: "dist",
    text: "コンパイルの結果。消しても作り直せるので、Gitには入れない。",
    madeByRun: true,
  },
];
