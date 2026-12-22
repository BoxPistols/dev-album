import {
  BookOpen,
  ChevronRight,
  ExternalLink,
  FlaskConical,
} from "lucide-react";
import {
  PAGE_SOURCES,
  type DisplaySource,
  type PageSourceEntry,
} from "@/data/page-sources";

interface PageSourcesProps {
  /** navigation.ts の path。sources.ts の usedBy と突き合わせる */
  path: string;
  title?: string;
}

const KIND_LABEL: Record<DisplaySource["kind"], string> = {
  "official-docs": "公式ドキュメント",
  "official-repo": "公式リポジトリ・仕様",
  "official-post": "公式アナウンス",
  standard: "オープン仕様",
  measured: "手元での実測",
  secondary: "二次情報（他者の測定）",
};

/**
 * 機械生成した出典のタイトルは URL を途中で切った文字列なので、そのまま出すと
 * 途切れて見える。URL から読める形（ホスト + パス）を作り直す。
 */
function urlLabel(source: DisplaySource): string {
  if (!source.url) return source.title;
  try {
    const url = new URL(source.url);
    return `${url.hostname.replace(/^www\./, "")}${url.pathname.replace(/\/$/, "")}`;
  } catch {
    return source.title;
  }
}

/** これを超える件数の出典は、本文の読みを妨げないよう既定で閉じる */
const OPEN_LIMIT = 3;

function sourcesFor(
  entries: readonly PageSourceEntry[],
  path: string,
): DisplaySource[] {
  return entries.filter((e) => e.pages.includes(path)).map((e) => e.source);
}

/** URL を持つ出典 1 件。手書き分と機械照合分で同じ見た目にする */
function SourceLink({
  source,
  label = source.title,
}: {
  source: DisplaySource;
  label?: string;
}) {
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-start gap-2 px-3 py-2 rounded-lg hover:bg-muted transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <ExternalLink
        size={14}
        aria-hidden="true"
        className="mt-0.5 text-primary flex-shrink-0"
      />
      <div className="min-w-0">
        <span className="text-sm font-medium text-primary underline underline-offset-2 break-words">
          {label}
        </span>
        <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
          {KIND_LABEL[source.kind]}
          <span className="mx-1.5 text-border">/</span>
          照合日 {source.verifiedAt}
        </p>
        {source.note && (
          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
            {source.note}
          </p>
        )}
      </div>
    </a>
  );
}

/**
 * ページが依拠する出典を sources.ts から描画する。
 * 出典の正本はレジストリ側にあり、ページには複製を置かない。
 *
 * 機械照合した出典（issue 49 の試行ページのみ）は既定で閉じた開閉ブロックに入れる。
 * 件数が多いページで本文の読みを妨げないため。
 */
export default function PageSources({
  path,
  title = "このページの出典",
}: PageSourcesProps) {
  const sources = sourcesFor(PAGE_SOURCES.curated, path);
  const generated = sourcesFor(PAGE_SOURCES.generated, path);
  if (sources.length === 0 && generated.length === 0) return null;

  const linked = sources.filter((s) => s.url);
  const measured = sources.filter((s) => s.kind === "measured");

  const linkedList = linked.length > 0 && (
    <ul className="space-y-2">
      {linked.map((s) => (
        <li key={s.id}>
          <SourceLink source={s} />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="rounded-xl border border-border bg-muted/40 p-5 my-6">
      {linked.length > OPEN_LIMIT ? (
        // 出典が多いページでは件数だけを見せ、開いたときに一覧を出す
        <details className="group">
          <summary className="flex items-center gap-2 px-2 py-1.5 -mx-2 rounded-lg cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-muted transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <ChevronRight
              size={14}
              aria-hidden="true"
              className="flex-shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-90"
            />
            <BookOpen
              size={16}
              aria-hidden="true"
              className="text-muted-foreground"
            />
            <span className="text-sm font-bold text-foreground">{title}</span>
            <span className="text-xs text-muted-foreground">
              {linked.length}件（開いて表示）
            </span>
          </summary>
          <div className="mt-3">{linkedList}</div>
        </details>
      ) : (
        <>
          <div className="flex items-center gap-2 mb-3">
            <BookOpen
              size={16}
              aria-hidden="true"
              className="text-muted-foreground"
            />
            <span className="text-sm font-bold text-foreground">{title}</span>
          </div>
          {linkedList}
        </>
      )}

      {measured.length > 0 && (
        <details className="group mt-4 pt-4 border-t border-border">
          {/* 同じ観測を参照するページが並ぶと、長い注記と再現コマンドが毎ページ同じ形で出る。
              何を根拠にしたかは一覧で分かるようにし、中身は開いたときだけ出す */}
          <summary className="flex items-center gap-2 px-2 py-1.5 -mx-2 rounded-lg cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-muted transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <ChevronRight
              size={14}
              aria-hidden="true"
              className="flex-shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-90"
            />
            <FlaskConical
              size={14}
              aria-hidden="true"
              className="flex-shrink-0 text-muted-foreground"
            />
            <span className="text-xs font-bold text-foreground">
              手元で再現した観測 {measured.length} 件
            </span>
          </summary>
          <ul className="space-y-3 mt-2">
            {measured.map((s) => (
              <li key={s.id}>
                <p className="text-xs font-medium text-foreground">
                  {s.title}
                  <span className="mx-1.5 text-border">/</span>
                  <span className="font-normal text-muted-foreground">
                    確認日 {s.verifiedAt}
                  </span>
                </p>
                {s.note && (
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                    {s.note}
                  </p>
                )}
                {/* 長いコマンドは横スクロールになる。キーボードでもスクロールできるようフォーカス可能にする */}
                <pre
                  tabIndex={0}
                  aria-label="再現コマンド"
                  className="mt-1 overflow-x-auto rounded bg-card border border-border p-2 text-xs leading-relaxed text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <code>{s.reproduce}</code>
                </pre>
              </li>
            ))}
          </ul>
        </details>
      )}

      {generated.length > 0 && (
        <details
          className={`group ${linked.length > 0 || measured.length > 0 ? "mt-4 pt-4 border-t border-border" : ""}`}
        >
          <summary className="flex items-center gap-2 px-2 py-1.5 -mx-2 rounded-lg cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-muted transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <ChevronRight
              size={14}
              aria-hidden="true"
              className="flex-shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-90"
            />
            <span className="text-xs font-bold text-foreground">
              機械照合した出典 {generated.length} 件
            </span>
          </summary>
          <p className="text-xs text-muted-foreground leading-relaxed mt-2 px-1">
            引用文が原文に逐語で含まれることは自動照合している。その引用がこのページの主張を支えているかどうかは、人が読んで判断する範囲で、ここには含まれない。
          </p>
          <ul className="mt-2 space-y-1">
            {generated.map((s) => (
              <li key={s.id}>
                <SourceLink source={s} label={urlLabel(s)} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
