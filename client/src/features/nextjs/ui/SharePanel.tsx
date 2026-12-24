import { useMemo } from "react";
import { ImageOff } from "lucide-react";
import { drawAsset } from "../core/image";
import { assetPathOf, readShare } from "../core/share";
import type { LabState, NextSample } from "../core/types";

const HOST = "example.com";
const HEADING = "text-xs font-bold text-foreground";
const EMPTY = "text-xs leading-relaxed text-muted-foreground";

function CardImage({ url, assets }: { url: string | null; assets: NextSample["assets"] }) {
  const asset = url ? assets?.[assetPathOf(url)] : undefined;
  if (asset) return <img src={drawAsset(asset)} alt={`${asset.label}の画像`} className="aspect-[1.91/1] w-full object-cover" />;
  return (
    <p className="flex aspect-[1.91/1] w-full flex-col items-center justify-center gap-1 bg-muted px-3 text-center text-xs text-muted-foreground">
      <ImageOff size={18} aria-hidden="true" />
      {url ? `${assetPathOf(url)}は、public/にありません` : "画像の指定なし"}
    </p>
  );
}

/** <head>のタグの値が、検索結果とSNSのカードのどこに出るかの見本 */
export default function SharePanel({ state: { html, title, url }, assets }: { state: LabState; assets: NextSample["assets"] }) {
  const { description, card, tags, title: found } = useMemo(() => readShare(html, title), [html, title]);
  const path = url.split(/[?#]/)[0];
  return (
    <div className="@container space-y-4 p-3">
      <div className="grid gap-x-3 gap-y-4 @xs:grid-cols-2">
        <section className="min-w-0 space-y-1.5">
          <h4 className={HEADING}>検索結果</h4>
          <div className="rounded-lg border border-border bg-background p-3">
            <p className="break-all text-xs text-muted-foreground">
              {HOST}
              {path === "/" ? "" : path}
            </p>
            <p className={`mt-0.5 break-words text-base ${found ? "text-primary" : "text-muted-foreground"}`}>
              {found ?? "（titleなし）"}
            </p>
            <p className="mt-0.5 line-clamp-3 break-words text-xs leading-relaxed text-foreground">
              {description ?? "（descriptionなし。検索エンジンが、本文から選びます）"}
            </p>
          </div>
        </section>
        <section className="min-w-0 space-y-1.5">
          <h4 className={HEADING}>SNSのカード</h4>
          <div className="max-w-56 overflow-hidden rounded-lg border border-border bg-background">
            <CardImage url={card.image} assets={assets} />
            <div className="border-t border-border px-3 py-2">
              <p className="text-xs text-muted-foreground">{card.siteName ?? HOST}</p>
              <p className="mt-0.5 line-clamp-2 break-words text-sm font-bold text-foreground">{card.title ?? "（題なし）"}</p>
              <p className="mt-0.5 line-clamp-2 break-words text-xs text-muted-foreground">{card.description ?? "（説明なし）"}</p>
            </div>
          </div>
        </section>
      </div>
      <section className="space-y-1.5">
        <h4 className={HEADING}>もとになった&lt;head&gt;の中身</h4>
        {tags.length === 0 ? (
          <p className={EMPTY}>まだありません</p>
        ) : (
          <dl className="space-y-1 text-xs text-foreground">
            {tags.map(([name, content], i) => (
              <div key={i} className="flex flex-wrap gap-x-2">
                <dt className="font-mono text-muted-foreground">{name}</dt>
                <dd className="min-w-0 break-all">{content}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>
      <p className={EMPTY}>実際の見え方は、検索エンジンやSNSごとに違います。ここでは、値がどこに出るかを示しています。</p>
    </div>
  );
}
