import { useEffect, useRef } from "react";
import HighlightedEditor, { type HighlightedEditorHandle } from "@/components/HighlightedEditor";
import { MarkButtons, type LineMark } from "@/components/editor-marks";
import { progressMarks } from "@/components/review-marks";

/** 編集欄の下にある、キーの使い方の説明の高さ（px） */
const HINT = 29;
/** 編集欄の上に出す、書き換える行のボタンの高さ（px） */
const BUTTONS = 41;

interface CodeEditorProps {
  file: string;
  code: string;
  onChange: (code: string) => void;
  /** 元のコードと、答えのコード。空欄（___）のある行に印を付けるために使う。足したファイルには無い */
  initialCode?: string;
  answer?: string | null;
  /** 間違いのある行（1から） */
  wrongLine?: number;
  height: number;
}

/** コード問題と同じ編集欄に、空欄のある行と、間違いのある行の印を付ける */
export default function CodeEditor({ file, code, onChange, initialCode = "", answer, wrongLine, height }: CodeEditorProps) {
  const editor = useRef<HighlightedEditorHandle>(null);
  const blanks = progressMarks(initialCode, answer ?? "", code);
  const wrong: LineMark[] = wrongLine ? [{ start: wrongLine - 1, end: wrongLine, state: "wrong", parts: [] }] : [];

  // ボタンが出るファイルと出ないファイルで、枠の全体の高さを変えない
  const inner = height - HINT - (blanks.length > 0 ? BUTTONS : 0);

  useEffect(() => {
    if (wrongLine) editor.current?.reveal(wrongLine);
  }, [file, wrongLine]);

  return (
    <>
      {blanks.length > 0 && (
        <div className="border-b border-[#313244] bg-[#181825] px-3 py-2">
          <MarkButtons marks={blanks} onSelect={(mark) => editor.current?.goTo(mark)} />
        </div>
      )}
      <HighlightedEditor
        key={file}
        ref={editor}
        code={code}
        onChange={onChange}
        marks={[...wrong, ...blanks]}
        minHeight={inner}
        maxHeight={`${inner}px`}
        ariaLabel={`${file}のコード`}
      />
    </>
  );
}
