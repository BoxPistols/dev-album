import { useState } from "react";
import { GripVertical, RotateCcw } from "lucide-react";
import TextField from "@/features/course/ui/TextField";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import UxLab from "../ui/UxLab";
import {
  BOX_INDEXES,
  CARDS,
  OTHERS,
  START,
  isComplete,
  isSplit,
  nextCard,
  renameBox,
  type BoxIndex,
  type CardId,
  type Sorting,
} from "./cards";

function Card({
  id,
  label,
  selected,
  onSelect,
}: {
  id: CardId;
  label: string;
  selected: boolean;
  onSelect: (id: CardId) => void;
}) {
  return (
    <button
      type="button"
      draggable
      aria-pressed={selected}
      onClick={() => onSelect(id)}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", id);
        onSelect(id);
      }}
      className={`flex min-h-11 w-full cursor-grab items-center gap-1.5 rounded-lg border-2 px-2 py-1.5 text-left text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${selected ? "border-primary bg-primary/10 font-bold" : "border-border bg-card"}`}
    >
      <GripVertical
        size={14}
        aria-hidden="true"
        className="shrink-0 text-muted-foreground"
      />
      {label}
    </button>
  );
}

/** カードを3つの箱に分け、作例の5人と比べる */
export default function CardSortLab({
  sorting,
  onChange,
}: {
  /** 木構造テストでも使うので、ページが持つ */
  sorting: Sorting;
  onChange: (sorting: Sorting) => void;
}) {
  const { names, places } = sorting;
  const [selected, setSelected] = useState<CardId | null>(CARDS[0].id);
  const [compared, setCompared] = useState(false);
  const complete = isComplete(places);
  const waiting = CARDS.filter(({ id }) => places[id] === undefined);
  const chosen = CARDS.find(({ id }) => id === selected);
  const renamed = names.some((name, i) => name !== START.names[i]);

  const move = (box: BoxIndex, id: CardId | null = selected) => {
    if (!id) return;
    const next = { ...places, [id]: box };
    onChange({ names, places: next });
    // 続けて分けられるように、残りの1枚目を選んでおく
    setSelected(nextCard(next));
  };

  return (
    <UxLab
      title="8枚のカードを、3つの箱に分ける"
      hint="動物園のサイトの構造を考えます。カードを選んで、入れたい箱の名前を押します。マウスなら、カードを下の箱へ引いて移すこともできます。"
      missions={[
        { text: "8枚のカードを、全部箱に入れる", met: complete },
        {
          text: "ほかの5人と比べて、行き先が割れたカードを見つける",
          met: compared && complete,
        },
        {
          text: "箱の名前を1つ、自分の言葉に変える",
          met: renamed && names.every((name) => name.trim() !== ""),
        },
      ]}
      note="5人の結果は作例です。実際は、人数を増やしてから、割れたカードについて理由を聞きます。"
    >
      <div className="min-h-56 @lg:min-h-28">
        <p className="mb-2 text-xs text-muted-foreground">
          まだ分けていないカード（{waiting.length}枚）
        </p>
        <ul className="flex flex-wrap gap-2">
          {waiting.map(({ id, label }) => (
            <li key={id}>
              <Card
                id={id}
                label={label}
                selected={selected === id}
                onSelect={setSelected}
              />
            </li>
          ))}
        </ul>
      </div>
      {/* 続けて押せるように、入れる先のボタンは、カードが動いても位置が変わらない所にまとめる */}
      <div className="rounded-lg border border-border bg-card p-3">
        <p role="status" className="min-h-10 text-sm text-foreground">
          {chosen
            ? `「${chosen.label}」は、どこへ入れますか？`
            : "全部入りました。箱の中のカードを押すと、別の箱へ移せます。"}
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {BOX_INDEXES.map((box) => (
            <button
              key={box}
              type="button"
              aria-disabled={selected === null}
              onClick={() => move(box)}
              className={`${SECONDARY_BUTTON} min-w-0 !px-2`}
            >
              <span className="line-clamp-2 min-w-0 break-words">
                {names[box].trim() || `箱${box + 1}`}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-3 @lg:grid-cols-3">
        {BOX_INDEXES.map((box) => (
          <div
            key={box}
            role="group"
            aria-label={`箱${box + 1}「${names[box]}」`}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const dropped = event.dataTransfer.getData("text/plain");
              const card = CARDS.find(({ id }) => id === dropped);
              if (card) move(box, card.id);
            }}
            className="min-h-32 min-w-0 space-y-2 rounded-lg border border-dashed border-border bg-background p-3 @lg:min-h-80"
          >
            <TextField
              label={`箱${box + 1}の名前`}
              value={names[box]}
              onChange={(name) =>
                onChange({ names: renameBox(names, box, name), places })
              }
            />
            <ul className="space-y-1.5">
              {CARDS.filter(({ id }) => places[id] === box).map(
                ({ id, label }) => (
                  <li key={id}>
                    <Card
                      id={id}
                      label={label}
                      selected={selected === id}
                      onSelect={setSelected}
                    />
                  </li>
                ),
              )}
            </ul>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-disabled={!complete}
          onClick={() => complete && setCompared(true)}
          className={PRIMARY_BUTTON}
        >
          ほかの5人と比べる
        </button>
        <button
          type="button"
          onClick={() => {
            onChange(START);
            setSelected(CARDS[0].id);
            setCompared(false);
          }}
          className={SECONDARY_BUTTON}
        >
          <RotateCcw size={16} aria-hidden="true" />
          始めから
        </button>
      </div>
      {compared && complete && (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <table className="w-full table-fixed text-sm text-foreground">
            <caption className="p-3 text-left text-sm leading-relaxed">
              行き先が割れた3枚は、置き場所を決める前に理由を聞きたいカードです。2つの箱から行けるようにする、名前を変える、などの手があります。
            </caption>
            <thead>
              <tr className="border-t border-border text-xs text-muted-foreground">
                <th className="w-[44%] py-2 pl-3 pr-1 text-left font-medium">
                  カード
                </th>
                {BOX_INDEXES.map((box) => (
                  <th key={box} className="px-1 py-2 text-center font-medium">
                    箱{box + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CARDS.map(({ id, label }) => (
                <tr key={id} className="border-t border-border">
                  <th
                    scope="row"
                    className="py-1.5 pl-3 pr-1 text-left font-normal"
                  >
                    {label}
                    {isSplit(id) && (
                      <strong className="block text-xs text-primary">
                        割れた
                      </strong>
                    )}
                  </th>
                  {BOX_INDEXES.map((box) => (
                    <td
                      key={box}
                      className="px-1 py-1.5 text-center tabular-nums"
                    >
                      {OTHERS[id][box]}人
                      {places[id] === box && (
                        <strong className="block text-xs">あなた</strong>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </UxLab>
  );
}
