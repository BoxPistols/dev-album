import { useEffect, useRef } from "react";
import { HighlightedEditor } from "@/components/CodingChallenge";

/** HighlightedEditorの1行の高さと、上の余白（px） */
const LINE = 22.75;
const PADDING = 16;
/** 編集欄の下にある、キーの使い方の説明の高さ */
const HINT = 29;

interface CodeEditorProps {
  file: string;
  code: string;
  onChange: (code: string) => void;
  /** 間違いのある行（1から） */
  wrongLine?: number;
  height: number;
}

/** コード問題と同じ編集欄に、行番号と、間違いのある行の印を付ける */
export default function CodeEditor({ file, code, onChange, wrongLine, height }: CodeEditorProps) {
  const box = useRef<HTMLDivElement>(null);
  const count = code.split("\n").length;

  // 別のファイルを開いたら、上から見せる
  useEffect(() => {
    box.current?.scrollTo(0, 0);
  }, [file]);
  useEffect(() => {
    const element = box.current;
    if (!element || !wrongLine) return;
    const top = PADDING + (wrongLine - 1) * LINE;
    if (top < element.scrollTop || top + LINE > element.scrollTop + element.clientHeight)
      element.scrollTo(0, Math.max(0, top - LINE * 3));
  }, [file, wrongLine]);

  return (
    <div
      ref={box}
      className="relative overflow-y-auto bg-[#1e1e2e] outline-offset-[-2px] focus-within:outline-2 focus-within:outline-[#89b4fa]"
      style={{ height }}
    >
      <ol
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-20 w-10 select-none bg-[#1e1e2e] py-4 text-right font-mono text-xs text-[#9399b2]"
        style={{ lineHeight: `${LINE}px` }}
      >
        {Array.from({ length: count }, (_, i) => (
          <li key={i} className={`pr-1.5 ${i + 1 === wrongLine ? "bg-[#8f2f45] font-bold text-[#f5f5f5]" : ""}`}>
            {i + 1 === wrongLine ? `!${i + 1}` : i + 1}
          </li>
        ))}
      </ol>
      {wrongLine !== undefined && wrongLine <= count && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 z-10 bg-[#f38ba8]/20"
          style={{ top: PADDING + (wrongLine - 1) * LINE, height: LINE }}
        />
      )}
      {/* 行番号の分だけ右へずらす。キーの使い方の説明は、いつも下に見せる */}
      <div className="[&_p]:sticky [&_p]:bottom-0 [&_p]:z-30 [&_pre]:!pl-12 [&_textarea]:!pl-12">
        <HighlightedEditor
          key={file}
          code={code}
          onChange={onChange}
          minHeight={height - HINT}
          ariaLabel={`${file}のコード`}
        />
      </div>
    </div>
  );
}
