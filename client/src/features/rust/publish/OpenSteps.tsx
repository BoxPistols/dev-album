import { Hourglass, Monitor, Smartphone, SquarePlus } from "lucide-react";
import { Code, IconItem } from "../ui/parts";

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
    <ol className="not-prose grid gap-2 lg:grid-cols-2">
      {steps.map(({ icon, title, text }) => (
        <IconItem key={title} icon={icon} title={title}>
          <p>{text}</p>
        </IconItem>
      ))}
    </ol>
  );
}
