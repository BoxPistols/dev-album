import type { ReactNode } from "react";
import type { MessageParts } from "../engine/http";

function Part({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[4.25rem_minmax(0,1fr)] gap-2">
      <dt className="pt-px text-xs text-muted-foreground">{name}</dt>
      <dd className="font-mono text-xs leading-relaxed text-foreground [overflow-wrap:anywhere] whitespace-pre-wrap">
        {children}
      </dd>
    </div>
  );
}

/** 生のメッセージ。1行目・ヘッダー・空行・本文の、どこがどの部分かを左に書く */
export default function MessageView({
  parts,
  firstLine,
}: {
  parts: MessageParts;
  /** 1行目の呼び名 */
  firstLine: string;
}) {
  return (
    <dl className="space-y-2">
      <Part name={firstLine}>
        <span className="font-bold">{parts.start}</span>
      </Part>
      <Part name="ヘッダー">
        {parts.headers.length === 0
          ? "（無い）"
          : parts.headers.map((header, i) => (
              <span key={i} className="block">
                <span className="text-primary">{header.name}</span>:{" "}
                {header.value}
              </span>
            ))}
      </Part>
      <Part name="空行">
        <span className="text-muted-foreground" aria-hidden="true">
          ↵
        </span>
        <span className="sr-only">ここまでがヘッダー</span>
      </Part>
      <Part name="本文">{parts.body || "（無い）"}</Part>
    </dl>
  );
}
