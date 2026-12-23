import { Hourglass, Monitor, Smartphone, SquarePlus } from "lucide-react";
import { Code } from "../ui/parts";

/** 公開を待ってから、スマホのホーム画面に置くまでの順番 */
export default function OpenSteps({ url }: { url: string }) {
  const steps = [
    {
      icon: Hourglass,
      title: "公開を待つ",
      text: (
        <>
          10分ほどかかることがあります。済むと、<Code>Pages</Code>の画面に
          <Code>Visit site</Code>が出ます。
        </>
      ),
    },
    {
      icon: Monitor,
      title: "PCで開く",
      text: url,
    },
    {
      icon: Smartphone,
      title: "スマホで開く",
      text: "同じURLを、自分あてに送って開きます。",
    },
    {
      icon: SquarePlus,
      title: "ホーム画面に置く",
      text: "ブラウザのメニューの「ホーム画面に追加」を選びます。次からは、1回押すだけで開けます。",
    },
  ];
  return (
    <ol className="not-prose divide-y divide-border rounded-xl border border-border bg-card">
      {steps.map(({ icon: Icon, title, text }) => (
        <li key={title} className="flex gap-3 p-4">
          <Icon
            size={20}
            aria-hidden="true"
            className="shrink-0 text-primary"
          />
          <div className="min-w-0 text-sm leading-relaxed">
            <p className="font-bold text-foreground">{title}</p>
            <p className="break-words text-muted-foreground">{text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
