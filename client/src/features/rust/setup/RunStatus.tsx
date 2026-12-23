import { Cog, PackageCheck, Play } from "lucide-react";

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
      {LINES.map(({ icon: Icon, title, text }) => (
        <li
          key={title}
          className="flex gap-3 rounded-xl border border-border bg-card p-4"
        >
          <Icon
            size={20}
            aria-hidden="true"
            className="shrink-0 text-primary"
          />
          <div className="min-w-0">
            <p className="font-mono text-sm font-bold text-foreground">
              {title}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {text}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
