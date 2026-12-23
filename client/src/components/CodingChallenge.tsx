import { useState, useEffect, useRef, useId } from 'react';
import { Code2, CheckCircle2, Lightbulb, RotateCcw, Eye, EyeOff } from 'lucide-react';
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
} from '@/lib/preview';
import P5Frame from '@/features/p5/P5Frame';
import { useTheme, isDarkTheme } from '@/contexts/ThemeContext';
import { incrementChallengePassCount, checkAchievements } from '@/hooks/useAchievements';
import { showAchievementToast } from './AchievementToast';

interface CodingChallengeProps {
  title: string;
  description: string;
  initialCode: string;
  answer: string;
  hints?: string[];
  /** 重要なキーワード: これらが含まれていれば正解とみなす */
  keywords?: string[];
  validator?: (input: string) => boolean;
  /** プレビューを表示するか */
  preview?: boolean;
  /** プレビュー種別: threejs / p5 / markdown / terminal / config / jsx（デフォルト自動判定） */
  previewType?: 'threejs' | 'p5' | 'markdown' | 'terminal' | 'config' | 'jsx';
  css?: string;
  /** プレビュー iframe に読み込む外部ライブラリ（MUI は import 文から自動検出される） */
  libs?: PreviewLib[];
}

/**
 * キーワードベースの緩い判定
 * initialCode が渡された場合、ユーザーが変更した部分のみを keyword チェック対象にする
 */
export function fuzzyCheck(code: string, answer: string, keywords?: string[], initialCode?: string): boolean {
  const normalize = (s: string) => s.replace(/\s+/g, ' ').trim();
  const normalizedCode = normalize(code);
  const normalizedAnswer = normalize(answer);

  if (normalizedCode === normalizedAnswer) return true;

  // 空欄（___）が残っていれば不正解。同じキーワードを入れる空欄が2か所あると、
  // 1か所埋めただけでキーワードの判定を通ってしまう（p5.jsマニュアルの点検で見つかった）。
  // 答えそのものに___を含む問題は無いが、念のため答えに無いときだけ当てる
  const BLANK = /\b___\b/;
  if (BLANK.test(code) && !BLANK.test(answer)) return false;

  if (keywords && keywords.length > 0) {
    // initialCode がある場合: ユーザーが変更した部分（差分）のみで判定
    // これにより、プリフィル済みコード内の keyword 誤マッチを防ぐ
    if (initialCode) {
      const normalizedInitial = normalize(initialCode);
      // 差分: initialCode にはないが userCode にはある部分を抽出
      // 行単位で比較し、変更された行のみを結合
      const initialLines = initialCode.split('\n').map(l => l.trim());
      const userLines = code.split('\n').map(l => l.trim());
      const changedParts = userLines
        .filter(line => line && !initialLines.includes(line))
        .join(' ');
      // 差分がない場合（何も変更していない）は不正解
      if (!changedParts || normalizedCode === normalizedInitial) return false;
      // keyword が差分部分に含まれているか確認（プリフィル部分は対象外）
      // 空白の入れ方で判定を変えない（`a=G`と`a = G`を同じに扱う）
      const compactChanged = changedParts.replace(/\s+/g, '');
      return keywords.every((kw) => compactChanged.includes(kw.replace(/\s+/g, '')));
    }
    // initialCode がない場合: 従来の全文チェック
    const compactCode = normalizedCode.replace(/\s+/g, '');
    return keywords.every((kw) => compactCode.includes(kw.replace(/\s+/g, '')));
  }

  const importantPatterns = [
    /interface\s+\w+/g,
    /type\s+\w+/g,
    /:\s*(?:string|number|boolean|ReactNode)/g,
    /\?\s*:/g,
    /'\w+'\s*\|/g,
    /\|\s*'\w+'/g,
  ];

  const tokens = new Set<string>();
  for (const pattern of importantPatterns) {
    const matches = answer.match(pattern);
    if (matches) matches.forEach((m) => tokens.add(normalize(m)));
  }

  if (tokens.size === 0) {
    const answerLines = normalizedAnswer.split(/[;\n]/).map(normalize).filter(Boolean);
    const matchCount = answerLines.filter((line) => normalizedCode.includes(line)).length;
    return matchCount >= Math.ceil(answerLines.length * 0.5);
  }

  const matchCount = Array.from(tokens).filter((t) => normalizedCode.includes(t)).length;
  return matchCount >= Math.ceil(tokens.size * 0.8);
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
  preview = false,
  previewType,
  css = '',
  libs,
}: CodingChallengeProps) {
  const { theme } = useTheme();
  const isDark = isDarkTheme(theme);
  const [code, setCode] = useState(initialCode);
  const [showAnswer, setShowAnswer] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [hintIndex, setHintIndex] = useState(0);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [matchInfo, setMatchInfo] = useState<{ matched: number; total: number } | null>(null);
  const [previewHtml, setPreviewHtml] = useState('');
  // p5は枠（P5Frame）が組み立てるので、打鍵が止まったあとのコードだけを持つ
  const [p5Code, setP5Code] = useState(initialCode);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // p5かどうかは元のコードで決める。編集中に括弧を1つ消しただけで判定が外れ、結果欄が別物になっていた
  const resolvedType = resolvePreviewType(code, previewType ?? (isP5Sketch(initialCode) ? 'p5' : undefined));
  // 配列 identity での再ビルドを避けるため中身で比較する
  const libsKey = libs?.join(',') ?? '';
  const resolvedLibs = libsKey ? (libsKey.split(',') as PreviewLib[]) : undefined;

  // プレビュー用 HTML をデバウンス生成
  useEffect(() => {
    if (!preview) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (resolvedType === 'p5') setP5Code(code);
      else setPreviewHtml(buildPreviewForType(resolvedType, code, css, isDark, resolvedLibs));
    }, 400);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, css, preview, isDark, resolvedType, libsKey]);

  // 初回プレビュー
  useEffect(() => {
    if (preview && resolvedType !== 'p5') setPreviewHtml(buildPreviewForType(resolvedType, code, css, isDark, resolvedLibs));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCheck = () => {
    let correct: boolean;
    if (validator) {
      correct = validator(code);
      setIsCorrect(correct);
      setMatchInfo(null);
    } else {
      correct = fuzzyCheck(code, answer, keywords, initialCode);
      setIsCorrect(correct);
      if (!correct && keywords && keywords.length > 0) {
        const initialLines = initialCode.split('\n').map(l => l.trim());
        const userLines = code.split('\n').map(l => l.trim());
        const changedParts = userLines.filter(line => line && !initialLines.includes(line)).join(' ');
        const compactChanged = changedParts.replace(/\s+/g, '');
        const matched = keywords.filter((kw) => compactChanged.includes(kw.replace(/\s+/g, ''))).length;
        setMatchInfo({ matched, total: keywords.length });
      } else {
        setMatchInfo(null);
      }
    }

    // 正解時: チャレンジカウントを増加 + 実績チェック
    if (correct) {
      incrementChallengePassCount();
      setTimeout(() => {
        const newlyUnlocked = checkAchievements();
        for (const achievement of newlyUnlocked) {
          showAchievementToast(achievement);
        }
      }, 100);
    }
  };

  const handleNextHint = () => {
    if (hintIndex < hints.length - 1) {
      setHintIndex((prev) => prev + 1);
    }
    setShowHint(true);
  };

  const handleReset = () => {
    setCode(initialCode);
    setShowAnswer(false);
    setShowHint(false);
    setHintIndex(0);
    setIsCorrect(null);
    setMatchInfo(null);
  };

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
              onChange={(v) => { setCode(v); setIsCorrect(null); setMatchInfo(null); }}
            />
          </div>
          {isP5 ? (
            <P5Frame
              code={p5Code}
              isDark={isDark}
              title={`プレビュー: ${title}`}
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
                srcDoc={previewHtml}
                className={`w-full h-full border-0 ${isThree ? 'block' : ''}`}
                style={isThree ? undefined : { minHeight: PREVIEW_MIN_HEIGHT }}
                sandbox="allow-scripts allow-same-origin"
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
            onChange={(v) => { setCode(v); setIsCorrect(null); setMatchInfo(null); }}
          />
        </div>
      )}

      {/* 結果表示 */}
      {isCorrect !== null && (
        <div
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg mb-4 ${
            isCorrect
              ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
              : 'bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300'
          }`}
        >
          {isCorrect ? (
            <>
              <CheckCircle2 size={18} />
              <span className="text-sm font-semibold">正解</span>
            </>
          ) : (
            <>
              <Code2 size={18} />
              <span className="text-sm font-semibold">{matchInfo ? `もう少し！キーワードが ${matchInfo.matched}/${matchInfo.total} 含まれています。` : 'もう少し！ヒントを確認してみましょう。'}</span>
            </>
          )}
        </div>
      )}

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

        {hints.length > 0 && (
          <button
            onClick={handleNextHint}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 text-sm hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors"
          >
            <Lightbulb size={14} />
            {showHint && hintIndex < hints.length - 1 ? '次のヒント' : 'ヒントを見る'}
          </button>
        )}

        <button
          onClick={() => setShowAnswer(!showAnswer)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border text-muted-foreground text-sm hover:bg-muted transition-colors"
        >
          {showAnswer ? <EyeOff size={14} /> : <Eye size={14} />}
          {showAnswer ? '模範解答を隠す' : '模範解答を見る'}
        </button>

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
