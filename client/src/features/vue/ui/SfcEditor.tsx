import { useId, useRef, type KeyboardEvent } from "react";
import { Highlight } from "prism-react-renderer";
import { CODE_THEME } from "@/lib/codeTheme";
import { indent } from "../core/editing";
import { highlightLanguageOf, Prism } from "../core/highlight";

const LINE_HEIGHT = 22;

/** はじめのコードの行数から決める、編集欄の高さ（px）。書き換えても変えず、画面が動かないようにする */
export const editorHeightOf = (code: string) =>
  Math.min(Math.max(code.split("\n").length, 10), 20) * LINE_HEIGHT + 24;

/**
 * 行番号の付いた編集欄。色を付けた文字の上に、透明なtextareaを重ねる。
 * キーの決まりはCodingChallengeの編集欄と同じ（Tabで字下げ、Escの後のTabで次へ）。
 */
export default function SfcEditor({
  file,
  code,
  onChange,
  height,
  problemLine,
  readOnly = false,
}: {
  file: string;
  code: string;
  onChange: (code: string) => void;
  height: number;
  /** 間違いのある行（1から） */
  problemLine?: number;
  readOnly?: boolean;
}) {
  // Escの直後のTab1回は、フォーカスの移動に使う
  const escaped = useRef(false);
  const hintId = useId();

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Escape") {
      escaped.current = true;
      return;
    }
    const leaving = escaped.current || readOnly;
    // Shiftだけを押しても、Escの効き目は残す（Esc→Shift+Tabで前へ戻れるように）
    if (event.key !== "Shift") escaped.current = false;
    if (event.key !== "Tab" || leaving) return;
    event.preventDefault();
    const field = event.currentTarget;
    const next = indent(
      { code, start: field.selectionStart, end: field.selectionEnd },
      event.shiftKey,
    );
    if (!next) return;
    onChange(next.code);
    requestAnimationFrame(() => {
      field.selectionStart = next.start;
      field.selectionEnd = next.end;
    });
  };

  return (
    <div>
      <div className="group relative">
        <div
          // 狭い画面では、結果まで1画面に入る高さに抑える
          className="max-h-[354px] lg:max-h-none overflow-auto overscroll-x-contain bg-[#1e1e2e] font-mono text-[13px]"
          style={{ height, lineHeight: `${LINE_HEIGHT}px` }}
        >
          <div className="relative w-max min-w-full min-h-full py-3">
            <Highlight
              prism={Prism}
              theme={CODE_THEME}
              code={code}
              language={highlightLanguageOf(file)}
            >
              {({ tokens, getTokenProps }) => (
                <pre
                  aria-hidden="true"
                  className="m-0 bg-transparent font-mono"
                >
                  {tokens.map((line, i) => {
                    const wrong = i + 1 === problemLine;
                    return (
                      <div
                        key={i}
                        className={`whitespace-pre pr-4 text-[#d4d4d4] ${wrong ? "bg-[#6b2737]" : ""}`}
                      >
                        <span
                          className={`sticky left-0 z-20 mr-3 inline-block w-10 select-none pr-2 text-right text-xs ${
                            wrong
                              ? "bg-[#8f2f45] font-bold text-[#f5f5f5]"
                              : "bg-[#1e1e2e] text-[#9399b2]"
                          }`}
                        >
                          {wrong ? `!${i + 1}` : i + 1}
                        </span>
                        {line.map((token, j) => {
                          const { key: _key, ...props } = getTokenProps({
                            token,
                          });
                          return <span key={j} {...props} />;
                        })}
                      </div>
                    );
                  })}
                </pre>
              )}
            </Highlight>
            <textarea
              value={code}
              onChange={(event) => onChange(event.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={() => {
                escaped.current = false;
              }}
              readOnly={readOnly}
              aria-label={`${file}のコード`}
              aria-describedby={hintId}
              aria-invalid={problemLine !== undefined}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              wrap="off"
              className="absolute inset-0 z-10 h-full w-full resize-none overflow-hidden whitespace-pre bg-transparent py-3 pl-[3.25rem] pr-4 font-mono text-[13px] text-transparent caret-white selection:bg-blue-500/30 focus:outline-none"
              style={{ lineHeight: `${LINE_HEIGHT}px`, tabSize: 2 }}
            />
          </div>
        </div>
        {/* 行番号より手前に描くため、フォーカスの枠は別に重ねる */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 border-2 border-[#89b4fa] opacity-0 group-focus-within:opacity-100"
        />
      </div>
      <p
        id={hintId}
        className="border-t border-border bg-muted px-3 py-1.5 text-xs text-muted-foreground"
      >
        {readOnly
          ? "このファイルは見るだけ。Tabで次の操作へ移動"
          : "Tabでインデント。EscのあとTabで次の操作へ移動"}
      </p>
    </div>
  );
}
