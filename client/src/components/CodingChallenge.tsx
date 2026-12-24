import { useState, useEffect, useRef, useId } from 'react';
import { useLocation } from 'wouter';
import { Code2, CheckCircle2, CircleAlert, History, Lightbulb, RotateCcw, Eye, EyeOff } from 'lucide-react';
import { Highlight } from 'prism-react-renderer';
import { CODE_THEME } from '@/lib/codeTheme';
import {
  buildPreviewHtml,
  buildThreePreviewHtml,
  isThreeCode,
  buildMarkdownPreviewHtml,
  buildTerminalPreviewHtml,
  buildConfigPreviewHtml,
  buildP5PreviewHtml,
  isP5Sketch,
  type PreviewLib,
  PREVIEW_SANDBOX,
} from '@/lib/preview';
import { checkChallenge, type ChallengeKeyword, type ChallengeResult } from '@/lib/challenge-check';
import { readPreviewError } from '@/lib/preview-error';
import P5Frame from '@/features/p5/P5Frame';
import { useTheme, isDarkTheme } from '@/contexts/ThemeContext';
import { incrementChallengePassCount, checkAchievements } from '@/hooks/useAchievements';
import { recordActivity } from '@/hooks/useStreak';
import { challengeId, readSolvedCode, recordSolved, useSolvedChallenges } from '@/hooks/useSolvedChallenges';
import { showAchievementToast } from './AchievementToast';

/** 書いたコードに、動かして見るための画面を足す組み立て方 */
export interface ChallengeStage {
  /** 書いたコードを受け取り、結果枠で動かすJSXとCSSを返す */
  build: (code: string) => { code: string; css: string };
  /** 足したもの・置き換えたものの説明。結果枠の下に出す */
  note?: string;
  libs?: PreviewLib[];
}

interface CodingChallengeProps {
  title: string;
  description: string;
  initialCode: string;
  answer: string;
  hints?: string[];
  /** 重要なキーワード: これらが含まれていれば正解とみなす。配列を入れると、その中のどれか1つでよい */
  keywords?: readonly ChallengeKeyword[];
  validator?: (input: string) => boolean;
  /** プレビューを表示するか */
  preview?: boolean;
  /** プレビュー種別: threejs / p5 / markdown / terminal / config / jsx（デフォルト自動判定） */
  previewType?: 'threejs' | 'p5' | 'markdown' | 'terminal' | 'config' | 'jsx';
  css?: string;
  /** プレビュー iframe に読み込む外部ライブラリ（MUI は import 文から自動検出される） */
  libs?: PreviewLib[];
  /** 関数だけ・CSSだけの問題に結果を出すための画面（data/reactStages.ts）。渡すとプレビューが付く */
  stage?: ChallengeStage;
}

/** プレビュータイプを自動判定 */
export function resolvePreviewType(code: string, previewType?: string): string {
  if (previewType) return previewType;
  if (isThreeCode(code)) return 'threejs';
  if (isP5Sketch(code)) return 'p5';

  const trimmed = code.trim();
  const trimmedLines = code.split('\n').filter(l => l.trim());

  // 全行が # コメントのみ → シェルテンプレート
  if (trimmedLines.length > 0 && trimmedLines.every(l => l.trim().startsWith('#'))) {
    return 'terminal';
  }

  // シェルコマンドを検知（# コメント行は除外）
  const codeLines = trimmedLines.filter(l => !l.trim().startsWith('#'));
  const shellPattern = /^\s*(git |ssh |npm |npx |node |curl |wget |sudo |apt |brew |cd |ls |mkdir |touch |cat |echo |source |chmod |mv |cp |rm |docker |kubectl |tmux |code |xcode-|pip |python|wsl |gh )/;
  if (codeLines.length > 0 && codeLines.some(l => shellPattern.test(l))) return 'terminal';
  // shebang
  if (/^#!\//.test(trimmed)) return 'terminal';

  // JSON → config
  if (/^\s*[\[{]/.test(trimmed) && /[\]}]\s*$/.test(trimmed)) return 'config';

  // Python 固有 syntax (def / from import / print + # コメント) → terminal 扱いで JSX トランスパイルを避ける
  if (/\bdef\s+\w+\s*\([^)]*\)\s*:\s*$/m.test(trimmed)) return 'terminal';
  if (/^from\s+\w+(\.\w+)*\s+import\s+/m.test(trimmed)) return 'terminal';
  const hasPython =
    /\bprint\s*\(/.test(trimmed) &&
    /^\s*#\s+[^!]/m.test(trimmed) &&
    !/\/\//.test(trimmed) &&
    !/console\./.test(trimmed);
  if (hasPython) return 'terminal';

  // JSX の兆候があれば早期に jsx を返す（YAML/CSS 誤判定防止）
  const hasJsxSignals = /\b(function|const|return|=>)\b/.test(trimmed) && /<[A-Za-z]/.test(trimmed);
  if (hasJsxSignals) return 'jsx';

  // YAML（--- で始まる or key: value パターンが支配的、ただし function/return があれば除外）
  if (/^---\s*$/m.test(trimmed) && !/\b(function|return)\b/.test(trimmed)) return 'config';
  if (!/\b(function|return|const|=>)\b/.test(trimmed)) {
    const yamlLines = codeLines.filter(l => /^\s*[\w-]+\s*:/.test(l));
    if (yamlLines.length > 0 && yamlLines.length >= codeLines.length * 0.4) return 'config';
  }

  // HTML（< で始まり JSX コンポーネントではない、または HTML コメント <!-- -->）
  if (/^\s*<!?(DOCTYPE|html|head|body|div|form|table|ul|ol|nav|header|main|footer|section|article|fieldset|input|label|select|textarea)\b/i.test(trimmed)) return 'terminal';
  if (/^\s*<!--/.test(trimmed)) return 'terminal';

  // コメントのみ（// で始まる行のみ）
  if (codeLines.length > 0 && codeLines.every(l => l.trim().startsWith('//'))) return 'terminal';

  // CSS（セレクタ + ブレース）
  if (/^\s*(@media|@keyframes|@import|:root|body|html|\.|#[a-z]|\.[\w-]+\s*\{|\*\s*\{)/m.test(trimmed)) {
    // JSX の style={{ }} と混同しないよう、function/return/=> がなければ CSS
    if (!/\b(function|return|=>)\b/.test(trimmed)) return 'terminal';
  }

  // Markdown（# 見出し + 本文）
  if (/^#{1,6}\s+\S/.test(trimmed) && !/\b(function|return|=>|const|let|var)\b/.test(trimmed)) return 'markdown';

  // TypeScript 型定義のみ（interface/type のみで function/return がない）
  if (/^\s*(interface|type)\s+\w+/.test(trimmed) && !/\b(function|return|=>)\b/.test(trimmed)) return 'terminal';

  // tmux.conf / set-option パターン
  if (/^\s*(set(-option)?|bind(-key)?|unbind)\s/.test(trimmed)) return 'terminal';

  // JSX fragment（function 定義なし、<tag で始まる）
  if (/^\s*<[a-z]/.test(trimmed) && !/\bfunction\b/.test(trimmed) && !/\bconst\b/.test(trimmed)) return 'terminal';

  return 'jsx';
}

/** プレビュータイプに応じた HTML を生成 */
function buildPreviewForType(
  type: string,
  code: string,
  css: string,
  isDark: boolean,
  libs?: readonly PreviewLib[],
): string {
  switch (type) {
    case 'threejs':
      return buildThreePreviewHtml(code, isDark);
    case 'p5':
      return buildP5PreviewHtml(code, isDark);
    case 'markdown':
      return buildMarkdownPreviewHtml(code, isDark);
    case 'terminal':
      return buildTerminalPreviewHtml(code, isDark);
    case 'config':
      return buildConfigPreviewHtml(code, isDark);
    default:
      return buildPreviewHtml(code, css, isDark, libs);
  }
}

/** コードの言語を推定 */
export function detectLanguage(code: string): 'tsx' | 'css' | 'bash' | 'markup' {
  const trimmed = code.trim();
  if (/^\s*(git |npm |npx |curl |ssh |cd |mkdir |brew |sudo |#)/.test(trimmed)) return 'bash';
  if (/^\s*(\.|#|@media|@keyframes|:root|body|html)\s*\{/.test(trimmed)) return 'css';
  if (/^\s*<(!DOCTYPE|html|div|section|form|table|ul|ol|nav|header|main|footer)/i.test(trimmed)) return 'markup';
  return 'tsx';
}

/** シンタックスハイライト付きエディタ */
export function HighlightedEditor({
  code,
  onChange,
  minHeight = 160,
  ariaLabel = 'チャレンジのコードエディタ',
}: {
  code: string;
  onChange: (v: string) => void;
  minHeight?: number;
  ariaLabel?: string;
}) {
  const highlightRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // Escの直後のTab1回はフォーカス移動に使う（Tabをインデントに使うと、キーボードだけでは抜けられないため）
  const escapedRef = useRef(false);
  const hintId = useId();
  const language = detectLanguage(code);
  const editorHeight = Math.max(minHeight, (code.split('\n').length + 1) * 22.75 + 32);

  const handleScroll = () => {
    if (highlightRef.current && textareaRef.current) {
      highlightRef.current.scrollTop = textareaRef.current.scrollTop;
      highlightRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  return (
    <div>
    <div className="relative" style={{ height: editorHeight }}>
      {/* ハイライト層 */}
      <div
        ref={highlightRef}
        className="absolute inset-0 overflow-auto pointer-events-none"
        aria-hidden="true"
      >
        <Highlight theme={CODE_THEME} code={code} language={language}>
          {({ tokens, getLineProps, getTokenProps }) => (
            <pre
              className="py-4 px-5 font-mono text-sm leading-relaxed m-0 bg-[#1e1e2e] w-fit min-w-full min-h-full"
              style={{ tabSize: 2 }}
            >
              {tokens.map((line, i) => {
                const { key: _lk, ...lineProps } = getLineProps({ line });
                return (
                  <div key={i} {...lineProps} className="whitespace-pre">
                    {line.map((token, j) => {
                      const { key: _tk, ...tokenProps } = getTokenProps({ token });
                      return <span key={j} {...tokenProps} />;
                    })}
                  </div>
                );
              })}
            </pre>
          )}
        </Highlight>
      </div>
      {/* 透明 textarea 層 */}
      <textarea
        ref={textareaRef}
        value={code}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        aria-describedby={hintId}
        onScroll={handleScroll}
        onBlur={() => { escapedRef.current = false; }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            escapedRef.current = true;
            return;
          }
          const escaped = escapedRef.current;
          escapedRef.current = false;
          if (e.key === 'Tab') {
            // Escの直後はブラウザ既定のフォーカス移動に任せる
            if (escaped) return;
            e.preventDefault();
            const ta = e.currentTarget;
            const start = ta.selectionStart;
            const end = ta.selectionEnd;
            if (e.shiftKey) {
              // Shift+Tab: 行頭のスペース2つを削除（逆インデント）
              const before = code.substring(0, start);
              const lineStart = before.lastIndexOf('\n') + 1;
              const line = code.substring(lineStart, end);
              if (line.startsWith('  ')) {
                const next = code.substring(0, lineStart) + code.substring(lineStart).replace(/^ {2}/, '');
                onChange(next);
                requestAnimationFrame(() => { ta.selectionStart = Math.max(lineStart, start - 2); ta.selectionEnd = Math.max(lineStart, end - 2); });
              }
            } else {
              // Tab: カーソル位置にスペース2つを挿入
              const next = code.substring(0, start) + '  ' + code.substring(end);
              onChange(next);
              requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = start + 2; });
            }
          }
        }}
        spellCheck={false}
        wrap="off"
        className="absolute inset-0 w-full h-full py-4 px-5 font-mono text-sm leading-relaxed bg-transparent text-transparent caret-white resize-none focus:outline-none selection:bg-blue-500/30 overflow-auto z-10 whitespace-pre"
        style={{ tabSize: 2 }}
      />
    </div>
    <p id={hintId} className="border-t border-border bg-muted px-3 py-1.5 text-xs text-muted-foreground">
      Tabでインデント。EscのあとTabで次の操作へ移動
    </p>
    </div>
  );
}

/** 判定の結果を、次に何をすればよいかが分かる文にする */
function resultMessage(result: ChallengeResult, runtimeError: string | null): string {
  switch (result.status) {
    case 'correct':
      return runtimeError === null ? '正解' : `あと少し！必要な語はそろっています。いまは動いていないので、次のエラーの行を直してください: ${runtimeError}`;
    case 'blank':
      return `空欄（___）があと${result.remaining}か所残っています。`;
    case 'short':
      return '元のコードを残したまま、空欄（___）のところだけを書き換えてください。「リセット」で元に戻せます。';
    case 'syntax':
      return `書き方に誤りがあり、まだ動きません。括弧・引用符・タグの閉じ忘れが無いか見てください: ${result.message}`;
    case 'mismatch':
      return result.total > 0
        ? `もう少し！${result.total}つのポイントのうち${result.matched}つが合っています。`
        : 'もう少し！「ヒントを見る」を押すと、直す場所の手がかりが出ます。';
  }
}

/**
 * 正解になってから記録するまでの待ち時間（ms）。
 * 結果の枠は動き始めてからエラーを知らせるので、動かないコードを「解いた」と残さないように少し待つ
 */
const RECORD_DELAY_WITH_PREVIEW = 800;

/** JSX・CSSなどの結果枠の、最低の高さ（px） */
const PREVIEW_MIN_HEIGHT = 160;

export default function CodingChallenge({
  title,
  description,
  initialCode,
  answer,
  hints = [],
  keywords,
  validator,
  preview: showPreview = false,
  previewType,
  css = '',
  libs,
  stage,
}: CodingChallengeProps) {
  const preview = showPreview || stage !== undefined;
  const { theme } = useTheme();
  const isDark = isDarkTheme(theme);
  const [path] = useLocation();
  const id = challengeId(path, title);
  const solved = useSolvedChallenges().isSolved(id);
  const [code, setCode] = useState(initialCode);
  const [showAnswer, setShowAnswer] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [hintIndex, setHintIndex] = useState(0);
  const [checked, setChecked] = useState<ChallengeResult | null>(null);
  // 結果枠の中で起きた実行時のエラー（枠から届く）。構文の誤りはchallenge-checkが見つける
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [previewHtml, setPreviewHtml] = useState('');
  // p5は枠（P5Frame）が組み立てるので、打鍵が止まったあとのコードだけを持つ
  const [p5Code, setP5Code] = useState(initialCode);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const frameRef = useRef<HTMLIFrameElement>(null);

  // p5かどうかは元のコードで決める。編集中に括弧を1つ消しただけで判定が外れ、結果欄が別物になっていた
  const codeType = resolvePreviewType(code, previewType ?? (isP5Sketch(initialCode) ? 'p5' : undefined));
  // 画面を足した問題は、CSSだけのコードでもJSXとして動かす
  const resolvedType = stage ? 'jsx' : codeType;
  // 配列 identity での再ビルドを避けるため中身で比較する
  const libsKey = (stage?.libs ?? libs)?.join(',') ?? '';
  const resolvedLibs = libsKey ? (libsKey.split(',') as PreviewLib[]) : undefined;

  const buildHtml = () => {
    const source = stage ? stage.build(code) : { code, css };
    return buildPreviewForType(resolvedType, source.code, source.css, isDark, resolvedLibs);
  };

  // プレビュー用 HTML をデバウンス生成
  useEffect(() => {
    if (!preview) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (resolvedType === 'p5') setP5Code(code);
      else setPreviewHtml(buildHtml());
    }, 400);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, css, stage, preview, isDark, resolvedType, libsKey]);

  // 初回プレビュー
  useEffect(() => {
    if (preview && resolvedType !== 'p5') setPreviewHtml(buildHtml());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 結果枠が新しいコードに入れ替わったら、前のコードのエラーは消す
  useEffect(() => { setRuntimeError(null); }, [previewHtml, p5Code]);

  useEffect(() => {
    const handle = (event: MessageEvent) => {
      const message = readPreviewError(event, frameRef.current?.contentWindow);
      if (message !== null) setRuntimeError(message);
    };
    window.addEventListener('message', handle);
    return () => window.removeEventListener('message', handle);
  }, []);

  const refreshPreview = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (resolvedType === 'p5') setP5Code(code);
    else setPreviewHtml(buildHtml());
  };

  const handleCheck = () => {
    const next = checkChallenge({ code, answer, previewType: codeType, keywords, initialCode, validator });
    setChecked(next);
    // 入力してすぐに押しても、いまのコードの結果で判定できるようにする
    if (preview) refreshPreview();
  };

  const handleEdit = (value: string) => {
    setCode(value);
    setChecked(null);
  };

  // 最初に押したときは1つ目を出し、続けて押すと次へ進む。最後まで見たら1つ目に戻る
  const handleNextHint = () => {
    if (showHint) setHintIndex((prev) => (prev + 1) % hints.length);
    setShowHint(true);
  };

  const handleReset = () => {
    setCode(initialCode);
    setShowAnswer(false);
    setShowHint(false);
    setHintIndex(0);
    setChecked(null);
  };

  // 語がそろっていても、結果枠で動いていないコードは正解にしない
  const passed = checked?.status === 'correct' && runtimeError === null;

  useEffect(() => {
    if (!passed) return;
    const timer = setTimeout(() => {
      // 同じ問題を何度解いても、数えるのは1回だけ
      if (recordSolved(id, code)) incrementChallengePassCount();
      recordActivity();
      for (const achievement of checkAchievements()) showAchievementToast(achievement);
    }, preview ? RECORD_DELAY_WITH_PREVIEW : 0);
    return () => clearTimeout(timer);
  }, [passed, id, code, preview]);

  const solvedCode = solved ? readSolvedCode(id) : null;

  const isP5 = resolvedType === 'p5';
  const isThree = resolvedType === 'threejs';
  // キャンバスに描く結果枠（p5・Three.js）は、エディタの高さに合わせず固定し、スクロールに追従させる。
  // エディタに合わせると2000px近くまで伸び、キャンバスと操作バーが画面の外に出ていた
  const canvasFrameClass = 'rounded-lg overflow-hidden border border-border md:self-start md:sticky md:top-3';
  const canvasFrameStyle = { height: 'min(440px, calc(100dvh - 96px))' };

  return (
    <div className="rounded-xl border-2 border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 p-6 my-6">
      {/* ヘッダー */}
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center">
          <Code2 className="text-white" size={16} />
        </div>
        <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">
          コーディングチャレンジ
        </span>
        {solved && (
          <span className="ml-auto inline-flex items-center gap-1 rounded bg-green-100 dark:bg-green-900/30 px-2 py-0.5 text-xs font-semibold text-green-800 dark:text-green-300">
            <CheckCircle2 size={14} aria-hidden="true" />
            解答済み
          </span>
        )}
      </div>

      <h4 className="text-lg font-semibold text-foreground mb-2">{title}</h4>
      <p className="text-sm text-muted-foreground mb-4 leading-relaxed">{description}</p>

      {/* エディタ + プレビュー */}
      {preview ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div className="rounded-lg overflow-hidden border border-border bg-[#1e1e2e]">
            <div className="flex items-center justify-between px-4 py-2 bg-[#181825] border-b border-[#313244]">
              <span className="text-xs font-mono text-[#cdd6f4]/60 uppercase">エディタ</span>
            </div>
            <HighlightedEditor
              code={code}
              onChange={handleEdit}
            />
          </div>
          {isP5 ? (
            <P5Frame
              code={p5Code}
              isDark={isDark}
              title={`プレビュー: ${title}`}
              onError={setRuntimeError}
              className={canvasFrameClass}
              style={canvasFrameStyle}
            />
          ) : (
          <div
            className={isThree ? `relative bg-muted ${canvasFrameClass}` : 'relative rounded-lg overflow-hidden border border-border bg-white dark:bg-[#1e1e2e]'}
            style={isThree ? canvasFrameStyle : { minHeight: PREVIEW_MIN_HEIGHT }}
          >
            <div className="absolute top-2 right-2 text-xs text-muted-foreground z-10 bg-background/80 px-2 py-0.5 rounded">
              プレビュー
            </div>
            {previewHtml && (
              <iframe
                ref={frameRef}
                srcDoc={previewHtml}
                className={`w-full h-full border-0 ${isThree ? 'block' : ''}`}
                style={isThree ? undefined : { minHeight: PREVIEW_MIN_HEIGHT }}
                sandbox={PREVIEW_SANDBOX}
                title="プレビュー"
              />
            )}
          </div>
          )}
        </div>
      ) : (
        <div className="rounded-lg overflow-hidden border border-border bg-[#1e1e2e] mb-4">
          <div className="flex items-center justify-between px-4 py-2 bg-[#181825] border-b border-[#313244]">
            <span className="text-xs font-mono text-[#cdd6f4]/60 uppercase">エディタ</span>
          </div>
          <HighlightedEditor
            code={code}
            onChange={handleEdit}
          />
        </div>
      )}

      {stage?.note && (
        <p className="-mt-2 mb-4 text-xs text-muted-foreground">プレビューの枠では、{stage.note}</p>
      )}

      {/* 結果表示。あとから入る文を読み上げられるよう、入れ物は先に置いておく */}
      <div role="status">
        {checked && (
          <div
            className={`flex items-start gap-2 px-4 py-2.5 rounded-lg mb-4 ${
              passed
                ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                : 'bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300'
            }`}
          >
            {passed ? (
              <CheckCircle2 size={18} className="mt-px flex-shrink-0" />
            ) : (
              <CircleAlert size={18} className="mt-px flex-shrink-0" />
            )}
            <span className="text-sm font-semibold break-words min-w-0">{resultMessage(checked, runtimeError)}</span>
          </div>
        )}
      </div>

      {/* ヒント */}
      {showHint && hints.length > 0 && (
        <div className="px-4 py-3 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 mb-4">
          <div className="flex items-center gap-2 mb-1">
            <Lightbulb size={14} className="text-amber-700 dark:text-amber-400" />
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
              ヒント {hintIndex + 1} / {hints.length}
            </span>
          </div>
          <p className="text-sm text-foreground/80">{hints[hintIndex]}</p>
        </div>
      )}

      {/* 模範解答 */}
      {showAnswer && (
        <div className="rounded-lg overflow-hidden border border-border bg-[#1e1e2e] mb-4">
          <div className="px-4 py-2 bg-[#181825] border-b border-[#313244]">
            <span className="text-xs font-mono text-emerald-400 uppercase">模範解答</span>
          </div>
          <pre className="p-4 font-mono text-sm leading-relaxed text-[#cdd6f4] overflow-x-auto whitespace-pre">
            {answer}
          </pre>
        </div>
      )}

      {/* アクションボタン */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={handleCheck}
          className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors"
        >
          チェックする
        </button>

        {hints.length > 0 && !(showHint && hints.length === 1) && (
          <button
            onClick={handleNextHint}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 text-sm hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors"
          >
            <Lightbulb size={14} />
            {!showHint ? 'ヒントを見る' : hintIndex < hints.length - 1 ? '次のヒント' : '最初のヒントに戻る'}
          </button>
        )}

        <button
          onClick={() => setShowAnswer(!showAnswer)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border text-muted-foreground text-sm hover:bg-muted transition-colors"
        >
          {showAnswer ? <EyeOff size={14} /> : <Eye size={14} />}
          {showAnswer ? '模範解答を隠す' : '模範解答を見る'}
        </button>

        {solvedCode !== null && solvedCode !== code && (
          <button
            onClick={() => handleEdit(solvedCode)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border text-muted-foreground text-sm hover:bg-muted transition-colors"
          >
            <History size={14} />
            前に解いたコードを開く
          </button>
        )}

        <button
          onClick={handleReset}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          <RotateCcw size={14} />
          リセット
        </button>
      </div>
    </div>
  );
}
