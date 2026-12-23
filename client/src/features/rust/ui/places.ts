import {
  BookOpen,
  Laptop,
  MousePointerClick,
  SquareTerminal,
  type LucideIcon,
} from "lucide-react";

/** コードをどこで動かすか。はじめのページの説明と、各ページの表示で同じものを使う */
export const PLACES = {
  page: {
    icon: MousePointerClick,
    label: "このページで試す",
    text: "図と演習。ブラウザだけで動く。インストールは要らない",
  },
  write: {
    icon: Laptop,
    label: "自分のPCで書く",
    text: "ファイル名の付いたコード。自分のプロジェクトに書く",
  },
  terminal: {
    icon: SquareTerminal,
    label: "ターミナルで打つ",
    text: "コマンド。すぐ下に、実際の結果を載せてある",
  },
  read: {
    icon: BookOpen,
    label: "読むだけ",
    text: "説明のための抜粋。書かなくてよい",
  },
} as const satisfies Record<
  string,
  { icon: LucideIcon; label: string; text: string }
>;

export type Place = keyof typeof PLACES;
