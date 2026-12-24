import { Copy, Check, ChevronDown, ChevronUp, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { COPY_FAILED, useCopy } from '@/hooks/useCopy';
import { Highlight, type Language } from 'prism-react-renderer';
import { CODE_THEME } from '@/lib/codeTheme';

interface CodeBlockProps {
  code: string;
  language?: string;
  title?: string;
  /** ヘッダー右側に出す短い注記（例: "対象チャンネルで実行"）。どこで打つコードかを示す */
  badge?: string;
  showLineNumbers?: boolean;
}

// prism-react-renderer が認識する言語名へのマッピング
const languageMap: Record<string, Language> = {
  ts: 'typescript',
  tsx: 'tsx',
  js: 'javascript',
  jsx: 'jsx',
  html: 'markup',
  css: 'css',
  json: 'json',
  bash: 'bash',
  sh: 'bash',
  shell: 'bash',
  terminal: 'bash',
  yaml: 'yaml',
  yml: 'yaml',
  markdown: 'markdown',
  md: 'markdown',
  sql: 'sql',
  graphql: 'graphql',
  diff: 'diff',
  python: 'python',
  go: 'go',
  rust: 'rust',
  glsl: 'cpp', // GLSLの文法は同梱されていないので、書き方の近いC++で色を付ける
};

/** この行数を超えるコードは、はじめは畳んで出す。長いコードが続くページで、本文の流れを見失わないため */
const FOLD_OVER_LINES = 40;
/** 畳んだときに見せる行数。最後の行を半分だけ見せて、続きがあることを示す */
const FOLDED_LINES = 20.5;
const LINE_HEIGHT_PX = 22.75;
const PADDING_PX = 16;

function resolveLanguage(lang: string): Language {
  const lower = lang.toLowerCase();
  return languageMap[lower] ?? (lower as Language);
}

export default function CodeBlock({
  code,
  language = 'tsx',
  title,
  badge,
  showLineNumbers = true,
}: CodeBlockProps) {
  const { status: copyStatus, copy } = useCopy();
  const [opened, setOpened] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyId = useId();
  const body = code.trim();
  const lineCount = body.split('\n').length;
  const foldable = lineCount > FOLD_OVER_LINES;
  const folded = foldable && !opened;

  const handleFold = () => {
    setOpened(!opened);
    // 畳むと下の本文が大きく上へ動くので、このコードの先頭を見せ直す
    if (opened) requestAnimationFrame(() => rootRef.current?.scrollIntoView({ block: 'nearest' }));
  };

  const prismLanguage = resolveLanguage(language);

  return (
    // w-0とmin-w-full: 長い行の幅を親へ伝えない（段組みやflexの中でも、枠の中だけが横に動く）
    <div ref={rootRef} className="w-0 min-w-full rounded-lg overflow-hidden border border-border bg-[#1e1e2e] text-slate-100 my-4">
      {/* ヘッダー */}
      {(title || language) && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2.5 bg-[#181825] border-b border-[#313244]">
          <div className="flex items-center gap-2 min-w-0">
            {language && (
              <span className="text-xs font-mono text-[#cdd6f4]/60 uppercase tracking-wider flex-shrink-0">
                {language}
              </span>
            )}
            {title && (
              <span className="min-w-0 break-words text-sm font-medium text-[#cdd6f4]">
                {title}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {badge && (
              <span className="inline-block rounded-full border border-[#45475a] px-2.5 py-0.5 text-xs font-medium text-[#cdd6f4] whitespace-nowrap">
                {badge}
              </span>
            )}
            <button
              onClick={() => void copy(code)}
              className="p-1.5 rounded hover:bg-[#313244] transition-colors"
              title={copyStatus === 'failed' ? COPY_FAILED : 'コードをコピー'}
            >
              {copyStatus === 'copied' ? (
                <Check size={16} className="text-[#a6e3a1]" />
              ) : copyStatus === 'failed' ? (
                <X size={16} className="text-[#f38ba8]" />
              ) : (
                <Copy size={16} className="text-[#cdd6f4]/60" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* コード本体（横スクロールをキーボードでも操作できるよう focusable にする） */}
      <Highlight theme={CODE_THEME} code={body} language={prismLanguage}>
        {({ tokens, getLineProps, getTokenProps }) => (
          <div
            id={bodyId}
            className="overflow-x-auto focus:outline-2 focus:outline-primary"
            // 隠れた行も残しておく（ページ内の検索と、検索から語の場所へ移る機能が見つけられるように）
            style={folded ? { maxHeight: PADDING_PX + FOLDED_LINES * LINE_HEIGHT_PX, overflowY: 'hidden' } : undefined}
            tabIndex={0}
            role="region"
            aria-label={title ? `コード: ${title}` : 'コードブロック'}
          >
            {/* Goなどgofmtがタブで字下げする言語を、既定の8桁で横に間延びさせない */}
            <pre className="p-4 font-mono text-sm leading-relaxed m-0" style={{ tabSize: 4 }}>
              {tokens.map((line, i) => {
                const { key: _lk, ...lineProps } = getLineProps({ line });
                return (
                  <div key={i} {...lineProps} className="flex">
                    {showLineNumbers && (
                      <span className="inline-block w-10 text-right pr-4 text-[#8b90a8] select-none flex-shrink-0 text-xs leading-relaxed">
                        {i + 1}
                      </span>
                    )}
                    <span className="flex-1">
                      {line.map((token, j) => {
                        const { key: _tk, ...tokenProps } = getTokenProps({ token });
                        return <span key={j} {...tokenProps} />;
                      })}
                    </span>
                  </div>
                );
              })}
            </pre>
          </div>
        )}
      </Highlight>

      {foldable && (
        <button
          type="button"
          onClick={handleFold}
          aria-expanded={opened}
          aria-controls={bodyId}
          className="flex w-full items-center justify-center gap-1.5 border-t border-[#313244] bg-[#181825] px-4 py-2.5 text-sm font-medium text-[#cdd6f4] hover:bg-[#313244] transition-colors"
        >
          {opened ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
          {opened ? 'コードを畳む' : `全${lineCount}行を開く`}
        </button>
      )}
    </div>
  );
}
