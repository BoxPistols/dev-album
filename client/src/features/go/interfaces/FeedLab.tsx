import { useId, useState } from "react";
import { Rss } from "lucide-react";
import { PRIMARY_BUTTON } from "@/features/course/ui/buttons";
import Choices from "@/features/course/ui/Choices";
import CodeLines from "@/features/course/ui/CodeLines";
import LabFrame from "@/features/course/ui/LabFrame";
import Verdict from "@/features/course/ui/Verdict";
import { loadKoshin, type ParsedFeed } from "../core/koshin";
import { EXAMPLES, SWITCH_SOURCE, caseLine, rootName } from "./shape";

type State =
  { kind: "idle" | "loading" | "failed" } | { kind: "done"; feed: ParsedFeed };

/** フィードを貼ると、parseFeedが形を見分けて読む */
export default function FeedLab() {
  const id = useId();
  const [text, setText] = useState(EXAMPLES[0].value);
  const [state, setState] = useState<State>({ kind: "idle" });
  const root = rootName(text);

  const change = (value: string) => {
    setText(value);
    setState({ kind: "idle" });
  };
  const read = async () => {
    setState({ kind: "loading" });
    try {
      const parse = await loadKoshin();
      setState({ kind: "done", feed: parse(text, Date.now()) });
    } catch {
      setState({ kind: "failed" });
    }
  };

  return (
    <LabFrame
      title="フィードを貼って、読んでみる"
      hint="例を選ぶか、お気に入りのサイトのフィードの中身を貼って、ボタンを押します。読んでいるのは、このページで書くparseFeedです。貼った文字は、どこにも送りません。"
    >
      <Choices
        label="フィードの例"
        items={EXAMPLES}
        value={text}
        onPick={change}
      />
      <div>
        <label
          htmlFor={id}
          className="mb-1 block text-xs text-muted-foreground"
        >
          フィードの中身
        </label>
        <textarea
          id={id}
          value={text}
          onChange={(event) => change(event.target.value)}
          spellCheck={false}
          rows={9}
          className="w-full rounded-lg border border-border bg-card p-3 font-mono text-xs leading-relaxed text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
      </div>
      <button
        type="button"
        aria-disabled={state.kind === "loading"}
        onClick={() => state.kind !== "loading" && void read()}
        className={PRIMARY_BUTTON}
      >
        <Rss size={16} aria-hidden="true" />
        parseFeedで読む
      </button>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <p className="mb-1 text-xs text-muted-foreground">
            最初の要素: <code>{root || "無し"}</code>
          </p>
          <CodeLines source={SWITCH_SOURCE} active={caseLine(root)} />
        </div>
        <div className="min-w-0 space-y-2">
          <div role="status">
            {state.kind === "idle" && (
              <p className="text-sm text-muted-foreground">
                ボタンを押すと、ここに記事が並びます
              </p>
            )}
            {state.kind === "loading" && (
              <p className="text-sm text-muted-foreground">
                Goのコードを読み込んでいます
              </p>
            )}
            {state.kind === "failed" && (
              <Verdict ok={false}>
                Goのコードを読み込めませんでした。もう一度ボタンを押してください
              </Verdict>
            )}
            {state.kind === "done" &&
              (state.feed.error !== undefined ? (
                <Verdict ok={false}>{state.feed.error}</Verdict>
              ) : (
                <Verdict ok>
                  {state.feed.title || "名前の無いサイト"}:{" "}
                  {state.feed.items.length}件
                </Verdict>
              ))}
          </div>
          {state.kind === "done" && state.feed.error === undefined && (
            <ul className="divide-y divide-border rounded-lg border border-border bg-card">
              {state.feed.items.slice(0, 5).map((item, i) => (
                <li key={i} className="break-words px-3 py-2 text-sm">
                  <span className="text-foreground">
                    {item.title || "（題名なし）"}
                  </span>
                  <span className="ml-2 text-xs text-muted-foreground">
                    {item.ago}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </LabFrame>
  );
}
