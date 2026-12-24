import { useState } from "react";
import { MessageCircle, RotateCcw } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import { SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import UxLab from "../ui/UxLab";
import { OPTIONS, VOICES, compare, optionOf, type OptionId } from "./story";

const ITEMS = OPTIONS.map(({ id, label }) => ({ label, value: id }));

/** 選んだ案と、試作の結果。結果が出るまでは人数を隠す */
function Outcome({
  heading,
  id,
  open,
}: {
  heading: string;
  id: OptionId | null;
  open: boolean;
}) {
  const option = id && optionOf(id);
  return (
    <div className="min-h-32 rounded-lg border border-border bg-card p-3 text-sm leading-relaxed text-foreground">
      <p className="text-xs text-muted-foreground">{heading}</p>
      <p className="font-bold">
        {option ? option.label : "まだ選んでいません"}
      </p>
      {option && open && (
        <>
          <p className="mt-1">
            受け取れた人:{" "}
            <strong className="text-lg tabular-nums">
              10人中{option.received}人
            </strong>
          </p>
          <p className="text-muted-foreground">{option.reason}</p>
        </>
      )}
    </div>
  );
}

/** 声を読む前と後で案を選び、試作の結果を比べる */
export default function AssumptionLab() {
  const [before, setBefore] = useState<OptionId | null>(null);
  const [read, setRead] = useState<ReadonlySet<number>>(new Set());
  const [after, setAfter] = useState<OptionId | null>(null);
  const readAll = read.size === VOICES.length;
  const finished = before !== null && after !== null;

  return (
    <UxLab
      title="声を読む前と後で、同じ問いに答える"
      hint="図書館で、予約した本を受け取りに来ない人が増えています。まず思いつきで案を1つ選び、声を読んでから、もう一度選びます。"
      missions={[
        { text: "声を読む前に、良さそうな案を1つ選ぶ", met: before !== null },
        { text: "5人の声を、全部読む", met: readAll },
        {
          text: "もう一度選んで、2つの案の試作の結果を比べる",
          met: finished,
        },
      ]}
      note="声も、試作の結果の人数も作例です。実際のテストでは、結果を見てから、また声を聞くところへ戻ります。"
    >
      <Choices<OptionId | null>
        label={
          before === null
            ? "1. いまの直感で選ぶ"
            : read.size === 0
              ? "1. いまの直感で選んだ案（声を読むまでは、選び直せます）"
              : "1. いまの直感で選んだ案（声を読む前の答えとして残します）"
        }
        showLabel
        items={ITEMS}
        value={before}
        onPick={(id) => {
          if (read.size === 0) setBefore(id);
        }}
      />
      <div>
        <p className="mb-1 text-xs text-muted-foreground">
          2. 受け取りに来なかった人の声（{read.size} / {VOICES.length}）
        </p>
        <ul className="grid gap-2 @xl:grid-cols-2">
          {VOICES.map(({ who, text }, i) => (
            <li key={who}>
              <button
                type="button"
                aria-expanded={read.has(i)}
                aria-disabled={before === null}
                onClick={() => {
                  if (before !== null) setRead(new Set([...read, i]));
                }}
                className="flex min-h-16 w-full items-center gap-3 rounded-lg border border-border bg-card px-3 py-2 text-left text-sm text-foreground aria-disabled:cursor-not-allowed aria-disabled:border-dashed focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <MessageCircle
                  size={18}
                  aria-hidden="true"
                  className="shrink-0 text-muted-foreground"
                />
                <span className="min-w-0">
                  <span className="block text-xs text-muted-foreground">
                    {who}
                  </span>
                  {read.has(i)
                    ? `「${text}」`
                    : before === null
                      ? "1を選ぶと読めます"
                      : "押して読む"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div>
        {readAll ? (
          <Choices<OptionId | null>
            label="3. 声を読んだあとに、もう一度選ぶ"
            showLabel
            items={ITEMS}
            value={after}
            onPick={setAfter}
          />
        ) : (
          <p className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">
            3. 5人の声を全部読むと、もう一度選べます。
          </p>
        )}
      </div>
      <div className="grid gap-2 @lg:grid-cols-2">
        <Outcome heading="声を読む前の案" id={before} open={finished} />
        <Outcome heading="声を読んだあとの案" id={after} open={finished} />
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p
          role="status"
          className="min-h-12 min-w-0 flex-1 basis-60 text-sm leading-relaxed text-foreground"
        >
          {before && after && compare(before, after)}
        </p>
        <button
          type="button"
          onClick={() => {
            setBefore(null);
            setRead(new Set());
            setAfter(null);
          }}
          className={SECONDARY_BUTTON}
        >
          <RotateCcw size={16} aria-hidden="true" />
          始めから
        </button>
      </div>
    </UxLab>
  );
}
