interface InteractiveNoteProps {
  /** 何が動くのか（例: 3Dのプレビュー） */
  kind: string;
  /** その部品の題や説明。無ければ種類だけを書く */
  label?: string;
}

/**
 * Markdownに直せない動く部品の位置に置く1行。
 * 黙って落とすと、前後の本文が指している「下のデモ」が何のことか読み手に分からなくなる。
 */
export default function InteractiveNote({ kind, label }: InteractiveNoteProps) {
  return (
    <p>
      <em>
        （{kind}
        {label ? `: ${label}` : ""}。元のページで動かせます）
      </em>
    </p>
  );
}
