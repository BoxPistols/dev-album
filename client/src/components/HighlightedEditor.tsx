import {
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type Ref,
} from "react";
import { Highlight } from "prism-react-renderer";
import { CODE_THEME } from "@/lib/codeTheme";
import { indent } from "@/lib/indent";
import {
  MARK_STYLES,
  MARK_TINT,
  selectMark,
  wrapParts,
  type EditorHandle,
  type LineMark,
} from "./editor-marks";

/** コードの言語を推定 */
export function detectLanguage(
  code: string,
): "tsx" | "css" | "bash" | "markup" {
  const trimmed = code.trim();
  if (/^\s*(git |npm |npx |curl |ssh |cd |mkdir |brew |sudo |#)/.test(trimmed))
    return "bash";
  if (/^\s*(\.|#|@media|@keyframes|:root|body|html)\s*\{/.test(trimmed))
    return "css";
  if (
    /^\s*<(!DOCTYPE|html|div|section|form|table|ul|ol|nav|header|main|footer)/i.test(
      trimmed,
    )
  )
    return "markup";
  return "tsx";
}

export interface HighlightedEditorHandle extends EditorHandle {
  /** 行（1から）が枠の外にあれば、枠の中だけを動かして見せる。フォーカスは動かさない */
  reveal: (line: number) => void;
}

interface HighlightedEditorProps {
  code: string;
  onChange: (value: string) => void;
  minHeight?: number;
  /** 長いコードを収める高さ。超えたら中でスクロールし、最初の印の行が見える所から始める */
  maxHeight?: string;
  ariaLabel?: string;
  marks?: readonly LineMark[];
  ref?: Ref<HighlightedEditorHandle>;
}

/**
 * 色を付けた文字の層に、透明な入力欄を重ねたエディタ。
 * 高さは文字の層で決まる。2つの層は、文字の大きさ・余白・折り返しの決まりをそろえておく
 */
export default function HighlightedEditor({
  code,
  onChange,
  minHeight = 160,
  maxHeight,
  ariaLabel = "チャレンジのコードエディタ",
  marks = [],
  ref,
}: HighlightedEditorProps) {
  const paneRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  // Escの直後のTab1回はフォーカス移動に使う（Tabをインデントに使うと、キーボードだけでは抜けられないため）
  const escapedRef = useRef(false);
  const hintId = useId();
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);
  const firstMark = marks[0]?.start ?? 0;
  /** 高さが変わる前の、動かしたくない物の画面の中の位置 */
  const anchorRef = useRef<{ element: Element; top: number } | null>(null);

  // 枠に収まっているかは、コードのほかに、画面の幅でも変わる（折り返しで行が伸びるため）
  useLayoutEffect(() => {
    const pane = paneRef.current;
    if (!pane || expanded) return;
    const measure = () =>
      setOverflowing(pane.scrollHeight > pane.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(pane);
    return () => observer.disconnect();
  }, [code, expanded]);

  // 開いたときと、たたんだときだけ、最初の印の行が見える所へ合わせる。打つたびには動かさない
  useLayoutEffect(() => {
    const pane = paneRef.current;
    const row = pane?.querySelectorAll<HTMLElement>("[data-line]")[firstMark];
    if (pane && row && !expanded)
      pane.scrollTop = row.offsetTop - pane.clientHeight / 3;
    // 伸び縮みした分だけページを動かし、見ていた行か、押したボタンを同じ場所に残す
    const anchor = anchorRef.current;
    anchorRef.current = null;
    if (anchor)
      window.scrollBy({
        top: anchor.element.getBoundingClientRect().top - anchor.top,
        behavior: "instant",
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expanded]);

  const toggle = () => {
    const pane = paneRef.current;
    const seen = Array.from(
      pane?.querySelectorAll<HTMLElement>("[data-line]") ?? [],
    ).find((row) => row.offsetTop >= (pane?.scrollTop ?? 0));
    const element = expanded ? toggleRef.current : seen;
    anchorRef.current = element
      ? { element, top: element.getBoundingClientRect().top }
      : null;
    setExpanded(!expanded);
  };

  useImperativeHandle(ref, () => ({
    goTo(mark) {
      if (!textareaRef.current) return;
      const line = selectMark(textareaRef.current, mark);
      layerRef.current
        ?.querySelectorAll("[data-line]")
        [line]?.scrollIntoView({ block: "center" });
    },
    reveal(line) {
      const pane = paneRef.current;
      const row = pane?.querySelectorAll<HTMLElement>("[data-line]")[line - 1];
      if (!pane || !row) return;
      const { offsetTop: top, offsetHeight: height } = row;
      if (
        top < pane.scrollTop ||
        top + height > pane.scrollTop + pane.clientHeight
      )
        pane.scrollTop = top - pane.clientHeight / 3;
    },
  }));

  return (
    <div className="[overflow-anchor:none]">
      <div className="group relative">
        <div
          ref={paneRef}
          className="overflow-y-auto"
          style={{ maxHeight: expanded ? undefined : maxHeight }}
        >
          <div
            className="relative font-mono text-sm leading-relaxed"
            style={{ tabSize: 2, fontVariantLigatures: "none" }}
          >
            <div ref={layerRef} aria-hidden="true">
              <Highlight
                theme={CODE_THEME}
                code={code}
                language={detectLanguage(code)}
              >
                {({ tokens, getLineProps, getTokenProps }) => (
                  <pre
                    className="m-0 bg-[#1e1e2e] pt-4 pb-10 [font:inherit]"
                    style={{ minHeight }}
                  >
                    {tokens.map((line, i) => {
                      const { key: _lineKey, ...lineProps } = getLineProps({
                        line,
                      });
                      const mark = marks.find(
                        ({ start, end }) => i >= start && i < end,
                      );
                      const style = mark && MARK_STYLES[mark.state];
                      const Icon = style?.icon;
                      const pieces = line.map((token) => ({
                        text: token.content,
                        render: (text: string, key: string) => {
                          const { key: _tokenKey, ...tokenProps } =
                            getTokenProps({
                              token: { ...token, content: text },
                            });
                          return <span key={key} {...tokenProps} />;
                        },
                      }));
                      return (
                        <div
                          key={i}
                          {...lineProps}
                          data-line={i + 1}
                          data-mark={mark?.state}
                          className="relative whitespace-pre-wrap break-words pr-4 pl-12"
                          style={{
                            ...lineProps.style,
                            ...(style && {
                              backgroundColor: `${style.color}${MARK_TINT}`,
                              boxShadow: `inset 3px 0 ${style.color}`,
                            }),
                          }}
                        >
                          <span
                            className={`absolute top-0 left-0 w-9 text-right text-xs leading-[1.4rem] select-none ${style ? "font-bold" : ""}`}
                            style={{ color: style?.color ?? "#9399b2" }}
                          >
                            {i + 1}
                          </span>
                          {Icon && i === mark?.start && (
                            <Icon
                              size={11}
                              strokeWidth={3}
                              className="absolute top-1.5 left-1.5"
                              style={{ color: style.color }}
                            />
                          )}
                          {wrapParts(
                            pieces,
                            i === mark?.start ? mark : undefined,
                          )}
                        </div>
                      );
                    })}
                  </pre>
                )}
              </Highlight>
            </div>
            <textarea
              ref={textareaRef}
              value={code}
              onChange={(e) => onChange(e.target.value)}
              aria-label={ariaLabel}
              aria-describedby={hintId}
              onBlur={() => {
                escapedRef.current = false;
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  escapedRef.current = true;
                  return;
                }
                const escaped = escapedRef.current;
                // Shiftだけを押しても、Escの効き目は残す（Esc→Shift+Tabで前へ戻れるように）
                if (e.key !== "Shift") escapedRef.current = false;
                if (e.key !== "Tab" || escaped) return;
                e.preventDefault();
                const field = e.currentTarget;
                const next = indent(
                  {
                    code,
                    start: field.selectionStart,
                    end: field.selectionEnd,
                  },
                  e.shiftKey,
                );
                if (!next) return;
                onChange(next.code);
                requestAnimationFrame(() =>
                  field.setSelectionRange(next.start, next.end),
                );
              }}
              spellCheck={false}
              className="absolute inset-0 z-10 h-full w-full resize-none overflow-hidden whitespace-pre-wrap break-words bg-transparent pt-4 pr-4 pb-10 pl-12 text-transparent caret-white [font:inherit] selection:bg-blue-500/30 focus:outline-none"
              style={{ tabSize: 2 }}
            />
          </div>
        </div>
        {/* 文字の層より手前に描くため、フォーカスの枠は別に重ねる */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 border-2 border-[#89b4fa] opacity-0 group-focus-within:opacity-100"
        />
      </div>
      <div
        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border bg-muted px-3 py-1.5 text-xs text-muted-foreground"
      >
        <p id={hintId}>Tabでインデント。EscのあとTabで次の操作へ移動</p>
        {overflowing && (
          <button
            type="button"
            ref={toggleRef}
            onClick={toggle}
            className="min-h-6 rounded px-1 font-medium text-foreground underline underline-offset-2 hover:bg-background"
          >
            {expanded ? "たたむ" : "全体を表示"}
          </button>
        )}
      </div>
    </div>
  );
}
