import { useState } from "react";
import { FileText, Folder, FolderOpen, RotateCcw } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import { SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import UxLab from "../ui/UxLab";
import { useFocusAfterSwap } from "../ui/useFocusAfterSwap";
import { CARDS, type Sorting } from "../card-sort/cards";
import {
  NEW_RUN,
  TASKS,
  TREES,
  isFinished,
  itemsIn,
  openBox,
  pickItem,
  summarize,
  treeOf,
  type Run,
  type TreeId,
} from "./trees";

const resultOf = (run: Run | undefined) => {
  if (!run) return "まだ";
  const { boxes, direct } = summarize(run);
  return `開いた箱${boxes}つ、1つ目で着いた課題${direct} / ${TASKS.length}`;
};

/** 名前だけの木で、目的の項目を探す */
export default function TreeTestLab({ sorting }: { sorting: Sorting }) {
  const [id, setId] = useState<TreeId>("staff");
  const [run, setRun] = useState(NEW_RUN);
  const [results, setResults] = useState<Partial<Record<TreeId, Run>>>({});
  const tree = treeOf(id, sorting);
  const finished = isFinished(run);
  const task = TASKS.at(run.finished.length);
  const wrong = CARDS.find((card) => card.id === run.wrong);
  // 正しい項目を選ぶと一覧が閉じるので、次の課題で最初に押せる箱へ移す
  const firstBox = useFocusAfterSwap<HTMLButtonElement>(run.finished.length);

  const change = (next: Run) => {
    setRun(next);
    if (isFinished(next)) setResults((prev) => ({ ...prev, [id]: next }));
  };

  return (
    <UxLab
      title="名前だけを頼りに、目的のページを探す"
      hint="見た目も検索も無い、名前だけの木です。課題を読み、ありそうな箱を開いて、目的の項目を押します。箱の名前を変えて、同じ課題を比べます。"
      missions={[
        {
          text: "「部署の名前」で、3つの課題を終える",
          met: results.staff !== undefined,
        },
        {
          text: "「来る人の言葉」で、3つの課題を終える",
          met: results.guest !== undefined,
        },
        {
          text: "上の見本で「自分が分けた箱」を作り、3つの課題を試す",
          met: results.own !== undefined,
        },
      ]}
      note="同じ課題を続けて行うので、あとの木ほど場所を覚えています。実際の木構造テストでは、木ごとに別の人へ頼みます。"
    >
      <Choices
        label="箱の名前の付け方"
        showLabel
        items={TREES}
        value={id}
        onPick={(value) => {
          setId(value);
          setRun(NEW_RUN);
        }}
      />
      <div className="min-h-96 space-y-3 rounded-lg border border-border bg-background p-4">
        {!tree ? (
          <p className="text-sm leading-relaxed text-foreground">
            「8枚のカードを、3つの箱に分ける」で、カードを全部箱に入れて、3つの箱に名前を付けると、ここで試せます。
          </p>
        ) : (
          <>
            <p role="status" className="min-h-14 text-foreground">
              <span className="block text-xs text-muted-foreground">
                {finished
                  ? "3つの課題が終わりました"
                  : `課題 ${run.finished.length + 1} / ${TASKS.length}`}
              </span>
              <strong>{task ? task.text : resultOf(run)}</strong>
            </p>
            <div className="grid gap-2 @lg:grid-cols-3">
              {tree.names.map((name, box) => {
                const open = run.box === box;
                const Icon = open ? FolderOpen : Folder;
                return (
                  <button
                    key={box}
                    ref={box === 0 ? firstBox : undefined}
                    type="button"
                    aria-expanded={open}
                    aria-disabled={finished}
                    onClick={() => !finished && change(openBox(run, box))}
                    className={`${SECONDARY_BUTTON} min-w-0 !justify-start aria-expanded:border-primary aria-expanded:font-bold`}
                  >
                    <Icon size={16} aria-hidden="true" className="shrink-0" />
                    <span className="line-clamp-2 min-w-0 break-words text-left">
                      {name}
                    </span>
                  </button>
                );
              })}
            </div>
            {run.box === null ? (
              <p className="text-sm text-muted-foreground">
                {finished
                  ? "箱の名前の付け方を変えて、もう一度試せます。"
                  : "ありそうな箱を1つ開きます。"}
              </p>
            ) : (
              <ul className="space-y-1.5">
                {itemsIn(tree, run.box).map(({ id: item, label }) => (
                  <li key={item}>
                    <button
                      type="button"
                      onClick={() => change(pickItem(run, item))}
                      className={`${SECONDARY_BUTTON} w-full !justify-start`}
                    >
                      <FileText
                        size={16}
                        aria-hidden="true"
                        className="shrink-0"
                      />
                      {label}
                    </button>
                  </li>
                ))}
                {itemsIn(tree, run.box).length === 0 && (
                  <li className="text-sm text-muted-foreground">
                    この箱は空です。
                  </li>
                )}
              </ul>
            )}
            <p role="status" className="min-h-5 text-sm text-foreground">
              {wrong && `「${wrong.label}」には、書いてありませんでした。`}
            </p>
          </>
        )}
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <dl className="min-w-0 flex-1 basis-64 space-y-1 text-sm text-foreground">
          {TREES.map(({ label, value }) => (
            <div key={value} className="flex flex-wrap gap-x-2">
              <dt className="text-muted-foreground">{label}:</dt>
              <dd className="tabular-nums">{resultOf(results[value])}</dd>
            </div>
          ))}
        </dl>
        <button
          type="button"
          onClick={() => setRun(NEW_RUN)}
          className={SECONDARY_BUTTON}
        >
          <RotateCcw size={16} aria-hidden="true" />
          この木をもう一度
        </button>
      </div>
    </UxLab>
  );
}
