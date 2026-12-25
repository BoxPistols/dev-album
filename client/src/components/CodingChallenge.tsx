import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { Code2, CheckCircle2, CircleAlert, History, Lightbulb, RotateCcw, Eye, EyeOff } from 'lucide-react';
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
import { includesKeyword, type ChallengeKeyword, type ChallengeResult } from '@/lib/challenge-check';
import { gradeChallenge, type Grade } from '@/lib/challenge-grade';
import { findSpots, placeSpots, spotProgress, type SpotState } from '@/lib/challenge-spots';
import { readPreviewError } from '@/lib/preview-error';
import P5Frame from '@/features/p5/P5Frame';
import { useTheme, isDarkTheme } from '@/contexts/ThemeContext';
import { incrementChallengePassCount, checkAchievements } from '@/hooks/useAchievements';
import { recordActivity } from '@/hooks/useStreak';
import { challengeId, readSolvedCode, recordSolved, useSolvedChallenges } from '@/hooks/useSolvedChallenges';
import { showAchievementToast } from './AchievementToast';
import HighlightedEditor, { type HighlightedEditorHandle } from './HighlightedEditor';
import { MarkButtons, MarkLink, markOf, type LineMark } from './editor-marks';
import { easyToMiss, reviewMarks } from './review-marks';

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
  /** 空欄（___）を置けない問題で、書き換える行を示す。元のコードの行の書き出しを、上から順に並べる */
  edits?: readonly string[];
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

/** 判定したときの、行の文と状態 */
interface Verdict {
  text: string;
  state: SpotState;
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

/** 判定の結果を、次に何をすればよいかが分かる文にする */
function resultMessage(result: ChallengeResult, code: string, runtimeError: string | null, states: readonly SpotState[]): string {
  const done = states.filter((state) => state === 'ok').length;
  switch (result.status) {
    case 'correct':
      return runtimeError === null ? '正解' : `あと少し！必要な語はそろっています。いまは動いていないので、次のエラーの行を直してください: ${runtimeError}`;
    case 'untouched':
      return 'まだ書き換えていません。印の付いた行を書き換えてから、もう一度押してください。';
    case 'blank':
      return `空欄（___）があと${result.remaining}か所残っています。`;
    case 'short':
      return '元のコードがほとんど残っていません。「リセット」で元に戻して、印の付いた行だけを書き換えてください。';
    case 'syntax':
      return `書き方に誤りがあり、まだ動きません。${easyToMiss(code)}の書き忘れが無いか見てください: ${result.message}`;
    case 'mismatch':
      if (states.length === 0) return 'まだ合っていません。「ヒントを見る」を押すと、直す場所の手がかりが出ます。';
      return done > 0
        ? `もう少し！${states.length}行のうち${done}行が合っています。次の行を見直してください。`
        : 'まだ合っている行がありません。次の行を見直してください。';
  }
}

/**
 * 正解になってから記録するまでの待ち時間（ms）。
 * 結果の枠は動き始めてからエラーを知らせるので、動かないコードを「解いた」と残さないように少し待つ
 */
const RECORD_DELAY_WITH_PREVIEW = 800;

/** エディタの最大の高さと、キャンバスに描く結果枠の高さ。並べたときに、書き換える行と結果が一緒に見える */
const PANE_HEIGHT = 'min(440px, calc(100dvh - 96px))';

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
  edits,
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
  const [grade, setGrade] = useState<Grade | null>(null);
  const checked = grade?.result ?? null;
  // 結果枠の中で起きた実行時のエラー（枠から届く）。構文の誤りはchallenge-checkが見つける
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [previewHtml, setPreviewHtml] = useState('');
  // p5は枠（P5Frame）が組み立てるので、打鍵が止まったあとのコードだけを持つ
  const [p5Code, setP5Code] = useState(initialCode);
  // 行ごとの判定。判定したときの文を控えておき、直した行だけ結果を消す
  const [verdicts, setVerdicts] = useState<Verdict[]>([]);
  const editorRef = useRef<HighlightedEditorHandle>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const frameRef = useRef<HTMLIFrameElement>(null);

  // p5かどうかは元のコードで決める。編集中に括弧を1つ消しただけで判定が外れ、結果欄が別物になっていた
  const codeType = resolvePreviewType(code, previewType ?? (isP5Sketch(initialCode) ? 'p5' : undefined));
  // 画面を足した問題は、CSSだけのコードでもJSXとして動かす
  const resolvedType = stage ? 'jsx' : codeType;
  // 配列 identity での再ビルドを避けるため中身で比較する
  const libsKey = (stage?.libs ?? libs)?.join(',') ?? '';
  const resolvedLibs = libsKey ? (libsKey.split(',') as PreviewLib[]) : undefined;

  const spots = useMemo(() => findSpots(initialCode, answer, keywords, edits), [initialCode, answer, keywords, edits]);
  const placed = useMemo(() => placeSpots(spots, initialCode, code), [spots, initialCode, code]);
  // 採点では合っていても、結果枠で動いていないあいだは「合っています」と出さない
  const broken = checked?.status === 'correct' && runtimeError !== null;
  const states = placed.map((spot, i): SpotState => {
    const verdict = verdicts[i];
    if (verdict?.text !== spot.text || (broken && verdict.state === 'ok')) return spotProgress(spot, initialCode);
    return verdict.state;
  });
  const { spots: spotMarks, editor: marks, unfinished } = reviewMarks(
    placed.map((spot, i) => markOf(spot, states[i], initialCode)),
    grade,
  );

  // 採点したら、見直す最初の行が、エディタの枠の外に隠れたままにならないようにする
  const firstLine = unfinished[0]?.mark.start;
  useLayoutEffect(() => {
    if (checked && firstLine !== undefined) editorRef.current?.reveal(firstLine + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked]);

  const goTo = (mark: LineMark) => editorRef.current?.goTo(mark);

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
    const next = gradeChallenge({ code, answer, previewType: codeType, keywords, initialCode, validator }, placed);
    setGrade(next);
    setVerdicts(placed.map(({ text }, i): Verdict => ({ text, state: next.states[i] })));
    // 入力してすぐに押しても、いまのコードの結果で判定できるようにする
    if (preview) refreshPreview();
  };

  const handleEdit = (value: string) => {
    // 動かなかったコードの「合っています」を、直している途中で出さない
    if (broken) setVerdicts((all) => all.map((verdict) => (verdict.state === 'ok' ? { ...verdict, state: 'edited' } : verdict)));
    setCode(value);
    setGrade(null);
  };

  /** 済んでいない最初の行に要る語のうち、まだ書いていない物が何番目か */
  const missingKeyword = (): number => {
    for (const [i, { spot, text }] of placed.entries()) {
      const index = states[i] === 'ok' ? undefined : spot.keywords.find((k) => !includesKeyword(text, keywords![k]));
      if (index !== undefined) return index;
    }
    return 0;
  };

  // 最初に押したときは1つ目（済んでいない行が分かれば、その行の分）を出し、続けて押すと次へ進む。最後まで見たら1つ目に戻る
  const handleNextHint = () => {
    if (showHint) setHintIndex((prev) => (prev + 1) % hints.length);
    // ヒントと要る語が1つずつ対応していれば、済んでいない最初の行のヒントから出す
    else if (hints.length === keywords?.length) setHintIndex(missingKeyword());
    setShowHint(true);
  };

  const handleReset = () => {
    setCode(initialCode);
    setShowAnswer(false);
    setShowHint(false);
    setHintIndex(0);
    setGrade(null);
    setVerdicts([]);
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
  const canvasFrameStyle = { height: PANE_HEIGHT };

  const editor = (
    <div className="rounded-lg overflow-hidden border border-border bg-[#1e1e2e]">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-4 py-2 bg-[#181825] border-b border-[#313244]">
        <span className="text-xs font-mono text-[#cdd6f4]/60 uppercase">エディタ</span>
        {placed.length > 0 && (
          <MarkButtons marks={spotMarks} onSelect={goTo} />
        )}
      </div>
      <HighlightedEditor ref={editorRef} code={code} onChange={handleEdit} marks={marks} maxHeight={PANE_HEIGHT} />
    </div>
  );

  return (
    <div className="rounded-xl border-2 border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 p-6 my-6">
      {/* ヘッダー */}
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 shrink-0 rounded-lg bg-emerald-500 flex items-center justify-center">
          <Code2 className="text-white" size={16} />
        </div>
        <span className="min-w-0 text-sm font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">
          コーディング
          <wbr />
          チャレンジ
        </span>
        {solved && (
          <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded bg-green-100 dark:bg-green-900/30 px-2 py-0.5 text-xs font-semibold text-green-800 dark:text-green-300">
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
          {editor}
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
        <div className="mb-4">{editor}</div>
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
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-semibold break-words">{resultMessage(checked, code, runtimeError, states)}</p>
              {unfinished.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {unfinished.map(({ mark, label }, i) => (
                    <li key={i}>
                      <MarkLink mark={mark} label={label} onSelect={() => goTo(mark)} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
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
