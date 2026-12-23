import { Cog, PackageCheck, Play } from "lucide-react";
import { IconItem } from "@/features/course/ui/parts";

const LINES = [
  {
    icon: Cog,
    title: "Compiling",
    text: "コードをプログラムに変える。型や借用の間違いは、ここで見つかる。",
  },
  {
    icon: PackageCheck,
    title: "Finished",
    text: "プログラムが、targetフォルダにできた。",
  },
  { icon: Play, title: "Running", text: "できたプログラムを動かす。" },
];

/** cargo runが出す、進み具合の行の意味 */
export default function RunStatus() {
  return (
    <ol className="not-prose grid grid-cols-1 gap-2 lg:grid-cols-3">
      {LINES.map(({ icon, title, text }) => (
        <IconItem key={title} icon={icon} title={<code>{title}</code>}>
          <p>{text}</p>
        </IconItem>
      ))}
    </ol>
  );
}
