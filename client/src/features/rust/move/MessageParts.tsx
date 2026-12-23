import {
  CircleAlert,
  MapPin,
  MessageSquareText,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { excerpt } from "../core/rust-source";
import { IconItem } from "@/features/course/ui/parts";
import { FIXES } from "./data";

const MESSAGE = FIXES.move.broken.result.output;

/** markは、メッセージの中でその行を見つけるための文字 */
const PARTS: {
  icon: LucideIcon;
  title: string;
  mark: string;
  text: string;
}[] = [
  {
    icon: CircleAlert,
    title: "起きたこと",
    mark: "error[",
    text: "持ち主が移ったあとの値を、借りようとしている。かっこの中は、エラーの番号。",
  },
  {
    icon: MapPin,
    title: "場所",
    mark: "-->",
    text: "ファイル名、行、その行の何文字目かが、順に並ぶ。",
  },
  {
    icon: MessageSquareText,
    title: "その場所で起きたこと",
    mark: "^^^^",
    text: "^^^^が指すところの説明。----の横には、関係のあるほかの場所の説明が出る。",
  },
  {
    icon: Wrench,
    title: "直し方の例",
    mark: "help:",
    text: "すぐ下に、直したコードが出る。ほかの直し方が合うこともある。",
  },
];

/** コンパイラーのメッセージで、最初に見るところ */
export default function MessageParts() {
  return (
    <ul className="not-prose space-y-2">
      {PARTS.map(({ icon, title, mark, text }) => (
        <IconItem key={mark} icon={icon} title={title}>
          <p>
            <code className="text-xs text-foreground">
              {excerpt(MESSAGE, mark, mark).replace(/^\|\s*/, "")}
            </code>
          </p>
          <p>{text}</p>
        </IconItem>
      ))}
    </ul>
  );
}
