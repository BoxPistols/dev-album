import { useState } from "react";
import {
  BookOpenCheck,
  DoorClosed,
  DoorOpen,
  FileJson,
  Newspaper,
  Rss,
  Search,
  Sparkles,
} from "lucide-react";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import LabFrame from "@/features/course/ui/LabFrame";
import { START, canPost, post, toggleClosed, update } from "./history";

/** サイトに記事が増えたとき、history.jsonに何が残るかを試す */
export default function HistoryLab() {
  const [state, setState] = useState(START);
  const { feed, items, closed, message } = state;
  const Door = closed ? DoorOpen : DoorClosed;

  return (
    <LabFrame
      title="前回の記事を覚えておく"
      hint="まず「確かめる」を押し、次に、サイトに記事を出してから、もう一度確かめてください。"
    >
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setState(update)}
          className={PRIMARY_BUTTON}
        >
          <Search size={16} aria-hidden="true" />
          確かめる
        </button>
        <button
          type="button"
          aria-disabled={!canPost(state)}
          onClick={() => setState(post)}
          className={SECONDARY_BUTTON}
        >
          <Newspaper size={16} aria-hidden="true" />
          サイトに記事を出す
        </button>
        <button
          type="button"
          onClick={() => setState(toggleClosed)}
          className={SECONDARY_BUTTON}
        >
          <Door size={16} aria-hidden="true" />
          {closed ? "サイトを開ける" : "サイトを閉じる"}
        </button>
      </div>
      <p role="status" className="min-h-6 text-sm font-bold text-foreground">
        {message}
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="min-w-0 rounded-lg border border-border bg-card p-3">
          <p className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Rss size={14} aria-hidden="true" className="text-primary" />
            サイトのフィード{closed && "（閉じている）"}
          </p>
          <ul className="space-y-1 text-sm text-foreground">
            {feed.map((title) => (
              <li key={title}>{title}</li>
            ))}
          </ul>
        </div>
        <div className="min-w-0 rounded-lg border border-border bg-card p-3">
          <p className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <FileJson size={14} aria-hidden="true" className="text-primary" />
            history.json
          </p>
          <ul className="space-y-1 text-sm text-foreground">
            {items.length === 0 && (
              <li className="text-muted-foreground">まだ無い</li>
            )}
            {items.map(({ title, unread }) => {
              const Icon = unread ? Sparkles : BookOpenCheck;
              return (
                <li key={title} className="flex items-start gap-1.5">
                  <Icon
                    size={14}
                    aria-hidden="true"
                    className="mt-1 shrink-0 text-primary"
                  />
                  <span className={`min-w-0 ${unread ? "font-bold" : ""}`}>
                    {title}
                    <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                      {unread ? "未読" : "既読"}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </LabFrame>
  );
}
