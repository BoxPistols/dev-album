import { useState } from "react";
import { Link2, PencilLine, RotateCcw } from "lucide-react";
import CodeBlock from "@/components/CodeBlock";
import Choices from "@/features/course/ui/Choices";
import { SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import { contrast, formatRatio, rgbOf } from "../core/color";
import ColorField from "../ui/ColorField";
import UxLab from "../ui/UxLab";
import { formatDtcg, toDtcg, type Theme } from "./dtcg";
import {
  COMPONENTS,
  INITIAL_TOKENS,
  PRIMITIVES,
  SEMANTICS,
  affectedComponents,
  colorOf,
  edgesOf,
  isPrimitive,
  isSemantic,
  relatedTo,
  type ComponentId,
  type Edge,
  type PrimitiveId,
  type SemanticId,
  type TokenId,
  type Tokens,
} from "./graph";
import { ROW, ROW_GAP } from "./layout";
import TokenLinks from "./TokenLinks";
import TokenPreview from "./TokenPreview";

const THEMES: { label: string; value: Theme }[] = [
  { label: "ライト", value: "light" },
  { label: "ダーク", value: "dark" },
];

const HEIGHT = COMPONENTS.length * (ROW + ROW_GAP) - ROW_GAP;

interface ColumnItem {
  id: TokenId;
  label?: string;
}

/** 同じ層の名前を縦に並べる。選んだ名前とつながる名前に、印を付ける */
function TokenColumn({
  heading,
  items,
  selected,
  related,
  colorOfToken,
  onSelect,
}: {
  heading: string;
  items: readonly ColumnItem[];
  selected: TokenId;
  related: ReadonlySet<TokenId>;
  colorOfToken: (id: TokenId) => string;
  onSelect: (id: TokenId) => void;
}) {
  return (
    <div className="min-w-0 flex-1">
      <p className="h-6 text-xs font-medium text-muted-foreground">{heading}</p>
      <ul className="flex flex-col" style={{ gap: ROW_GAP }}>
        {items.map(({ id, label }) => {
          const isSelected = id === selected;
          const isRelated = related.has(id);
          return (
            <li key={id}>
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelect(id)}
                style={{ height: ROW }}
                className={`flex w-full items-center gap-2 rounded-lg border bg-card px-2 text-left text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${isSelected ? "border-2 border-primary" : isRelated ? "border-primary" : "border-border"}`}
              >
                <span
                  aria-hidden="true"
                  className="h-6 w-6 shrink-0 rounded border border-border"
                  style={{ backgroundColor: colorOfToken(id) }}
                />
                <span className="min-w-0 flex-1">
                  <span
                    className={`block truncate font-mono text-xs ${isSelected || isRelated ? "font-bold" : ""}`}
                  >
                    {id}
                  </span>
                  {label && (
                    <span className="block truncate text-xs text-muted-foreground">
                      {label}
                    </span>
                  )}
                </span>
                {isSelected && (
                  <PencilLine
                    size={16}
                    aria-hidden="true"
                    className="shrink-0 text-primary"
                  />
                )}
                {isRelated && (
                  <>
                    <Link2
                      size={16}
                      aria-hidden="true"
                      className="shrink-0 text-primary"
                    />
                    <span className="sr-only">つながる名前</span>
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** 選んだ名前の中身を変える欄。原液は色、用途名と部品は参照先 */
function TokenEditor({
  tokens,
  theme,
  selected,
  onChange,
}: {
  tokens: Tokens;
  theme: Theme;
  selected: TokenId;
  onChange: (tokens: Tokens) => void;
}) {
  if (isPrimitive(selected)) {
    return (
      <ColorField
        key={selected}
        label={`${selected}の色`}
        value={tokens.primitives[selected]}
        onChange={(hex) =>
          onChange({
            ...tokens,
            primitives: { ...tokens.primitives, [selected]: hex },
          })
        }
      />
    );
  }
  if (isSemantic(selected)) {
    return (
      <Choices<PrimitiveId>
        label={`${selected}が、${theme === "light" ? "ライト" : "ダーク"}で指す原液`}
        showLabel
        items={PRIMITIVES.map(({ id }) => ({ label: id, value: id }))}
        value={tokens.semantics[selected][theme]}
        onPick={(primitive) =>
          onChange({
            ...tokens,
            semantics: {
              ...tokens.semantics,
              [selected]: { ...tokens.semantics[selected], [theme]: primitive },
            },
          })
        }
      />
    );
  }
  return (
    <Choices<SemanticId>
      label={`${selected}が指す用途名`}
      showLabel
      items={SEMANTICS.map(({ id }) => ({ label: id, value: id }))}
      value={tokens.components[selected]}
      onPick={(semantic) =>
        onChange({
          ...tokens,
          components: { ...tokens.components, [selected]: semantic },
        })
      }
    />
  );
}

/** 原液・用途名・部品の参照を変え、変更の届く範囲を見る */
export default function TokenLab() {
  const [tokens, setTokens] = useState(INITIAL_TOKENS);
  const [theme, setTheme] = useState<Theme>("light");
  const [selected, setSelected] = useState<TokenId>("blue/600");
  const [opened, setOpened] = useState(false);

  const edges = edgesOf(tokens, theme);
  const { up, down } = relatedTo(tokens, theme, selected);
  const related = new Set([...up, ...down]);
  const lit = new Set<TokenId>([selected, ...related]);
  const isActive = ({ from, to }: Edge) => lit.has(from) && lit.has(to);
  const affected = affectedComponents(tokens, theme, selected);
  const color = (id: TokenId) => colorOf(tokens, theme, id);
  const ratio = contrast(
    rgbOf(color("button/label")),
    rgbOf(color("button/background")),
  );
  const column = {
    selected,
    related,
    colorOfToken: color,
    onSelect: setSelected,
  };

  return (
    <UxLab
      title="1つの名前を変えて、届く範囲を見る"
      hint="下の一覧で名前を押すと、つながる名前に鎖の印が付き、上の欄で中身を変えられます。点線で囲んだ部品が、その変更の届く先です。"
      missions={[
        {
          text: "blue/600の色を変えて、3つの部品が同時に変わるのを見る",
          // ダークではblue/600を使う部品が無く、色を変えても画面は変わらない
          met:
            tokens.primitives["blue/600"] !==
              INITIAL_TOKENS.primitives["blue/600"] &&
            affectedComponents(tokens, theme, "blue/600").length >= 3,
        },
        {
          text: "ダークに切り替え、color/actionが指す原液が変わるのを見る",
          met: theme === "dark" && selected === "color/action",
        },
        {
          text: "タブの印だけを、別の用途名につなぎ替える",
          met: tokens.components["tab/indicator"] !== "color/action",
        },
        {
          text: "書き出しを開いて、{ }の参照が残っているのを見つける",
          met: opened,
        },
      ]}
      note="色だけを扱う小さな見本です。実際のトークンには、余白や文字の大きさなども入ります。"
    >
      <Choices
        label="テーマ"
        showLabel
        items={THEMES}
        value={theme}
        onPick={setTheme}
      />
      <div className="grid gap-4 @2xl:grid-cols-2">
        <div className="min-h-44">
          <TokenEditor
            tokens={tokens}
            theme={theme}
            selected={selected}
            onChange={setTokens}
          />
        </div>
        <TokenPreview
          tokens={tokens}
          theme={theme}
          affected={new Set<ComponentId>(affected.map(({ id }) => id))}
        />
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p
          role="status"
          className="min-h-12 min-w-0 flex-1 basis-64 text-sm leading-relaxed text-foreground"
        >
          <strong className="font-mono">{selected}</strong>
          の変更が届く部品は
          <strong>
            {affected.length > 0 ? `${affected.length}つ` : "ありません"}
          </strong>
          {affected.length > 0 &&
            `（${affected.map(({ label }) => label).join("・")}）`}
          。ボタンの文字と背景は{formatRatio(ratio)}で、通常の文字のAAを
          {ratio >= 4.5 ? "満たす" : "満たさない"}
        </p>
        <button
          type="button"
          onClick={() => setTokens(INITIAL_TOKENS)}
          className={SECONDARY_BUTTON}
        >
          <RotateCcw size={16} aria-hidden="true" />
          最初の値に戻す
        </button>
      </div>
      <div className="flex flex-col gap-4 @2xl:flex-row @2xl:gap-0">
        <TokenColumn
          heading="原液（プリミティブ）"
          items={PRIMITIVES}
          {...column}
        />
        <TokenLinks
          left={PRIMITIVES}
          right={SEMANTICS}
          edges={edges.filter(({ to }) => isPrimitive(to))}
          isActive={isActive}
          height={HEIGHT}
        />
        <TokenColumn
          heading="用途名（セマンティック）"
          items={SEMANTICS}
          {...column}
        />
        <TokenLinks
          left={SEMANTICS}
          right={COMPONENTS}
          edges={edges.filter(({ to }) => isSemantic(to))}
          isActive={isActive}
          height={HEIGHT}
        />
        <TokenColumn
          heading="部品専用（コンポーネント）"
          items={COMPONENTS}
          {...column}
        />
      </div>
      <details
        className="rounded-lg border border-border bg-card"
        onToggle={(event) => event.currentTarget.open && setOpened(true)}
      >
        <summary className="min-h-11 cursor-pointer rounded-lg px-3 py-3 text-sm font-medium text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          DTCG形式で書き出す（いまの{theme === "light" ? "ライト" : "ダーク"}
          の値）
        </summary>
        <div className="space-y-3 border-t border-border p-3">
          <p className="text-sm leading-relaxed text-foreground">
            デザインツールとコードの間で、トークンを受け渡すための共通の書き方です。
            <code className="font-mono">{"{blue.600}"}</code>
            のような波かっこは、別のトークンへの参照です。ライトとダークの切り替えは別の仕様が扱うので、ここでは選んでいるテーマの値だけを書き出しています。
          </p>
          <div
            role="region"
            aria-label="書き出した値"
            tabIndex={0}
            className="max-h-96 overflow-y-auto rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <CodeBlock
              code={formatDtcg(toDtcg(tokens, theme))}
              language="json"
              title={`${theme}.tokens.json`}
              showLineNumbers={false}
            />
          </div>
        </div>
      </details>
    </UxLab>
  );
}
