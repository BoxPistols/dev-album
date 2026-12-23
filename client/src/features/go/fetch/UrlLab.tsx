import { useState } from "react";
import { ArrowDown, Rss } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import TextField from "@/features/course/ui/TextField";
import Verdict from "@/features/course/ui/Verdict";
import { fullUrl } from "./full-url";

const BASE = "https://cafe.example/blog/feed.xml";
const EXAMPLES = [
  { label: "https://から", value: "https://cafe.example/news/1" },
  { label: "/から", value: "/news/1" },
  { label: "名前だけ", value: "winter.html" },
  { label: "javascript:", value: "javascript:alert(1)" },
];

/** フィードに書いてある記事のURLが、どう直されるかを見る */
export default function UrlLab() {
  const [link, setLink] = useState(EXAMPLES[1].value);
  const full = fullUrl(BASE, link);
  return (
    <LabFrame
      title="記事のURLを、開ける形にする"
      hint="フィードに書いてあるURLを変えると、アプリが開くURLが変わります。"
    >
      <p className="flex items-center gap-2 break-all rounded-lg border border-border bg-card p-3 text-sm text-foreground">
        <Rss size={16} aria-hidden="true" className="shrink-0 text-primary" />
        フィードのURL: {BASE}
      </p>
      <Choices
        label="書き方の例"
        items={EXAMPLES}
        value={link}
        onPick={setLink}
      />
      <TextField
        label="フィードに書いてある、記事のURL"
        value={link}
        onChange={setLink}
        mono
      />
      <ArrowDown
        size={20}
        aria-hidden="true"
        className="mx-auto text-primary"
      />
      <div role="status">
        {full ? (
          <Verdict ok>{full}</Verdict>
        ) : (
          <Verdict ok={false}>空にする。題名だけを出し、リンクにしない</Verdict>
        )}
      </div>
    </LabFrame>
  );
}
