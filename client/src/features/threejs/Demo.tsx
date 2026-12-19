import { useEffect, useState, type ReactNode } from "react";
import { buildThreePreviewHtml } from "@/lib/preview";
import { useTheme, isDarkTheme } from "@/contexts/ThemeContext";
import CodeBlock from "@/components/CodeBlock";
import { Check } from "lucide-react";

interface DemoProps {
  title: string;
  /** プレビューで動かす全コード（素のThree.js） */
  code: string;
  /** 3Dの表示の高さ（px） */
  height?: number;
  /** 3Dの上に置く操作（スライダー・切り替え） */
  controls?: ReactNode;
}

// 長いデモをCodePreviewに渡すと、プレビューがコード欄と同じ高さまで伸びて縦長になる。
// 3Dは指定した高さのiframeで見せ、全コードは折りたたみで読めるようにする。
// 操作で値が変わったら、少し待ってからプレビューを作り直す
export default function Demo({ title, code, height = 300, controls }: DemoProps) {
  const [shown, setShown] = useState(code);
  const { theme } = useTheme();
  const dark = isDarkTheme(theme);
  useEffect(() => {
    const timer = window.setTimeout(() => setShown(code), 300);
    return () => window.clearTimeout(timer);
  }, [code]);
  return (
    <div className="mb-8">
      {controls && <div className="space-y-3 mb-3 p-4 bg-card border border-border rounded-lg">{controls}</div>}
      <div className="rounded-lg overflow-hidden border border-border">
        <div className="px-3 py-1.5 text-xs text-muted-foreground bg-muted border-b border-border">{title}</div>
        <iframe
          key={shown}
          srcDoc={buildThreePreviewHtml(shown, dark)}
          sandbox="allow-scripts allow-same-origin"
          title={`プレビュー: ${title}`}
          className="block w-full border-0"
          style={{ height }}
        />
      </div>
      <details className="mt-2 group">
        <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground py-1">このデモの全コードを見る</summary>
        <CodeBlock language="js" title={title} code={code} />
      </details>
    </div>
  );
}

interface ToggleProps {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

export function Toggle({ label, value, onChange }: ToggleProps) {
  return (
    <button
      type="button"
      aria-pressed={value}
      onClick={() => onChange(!value)}
      className={`text-sm px-3 py-1.5 rounded-md border transition-colors duration-150 ${
        value ? "border-primary bg-primary/10 text-foreground font-semibold" : "border-border text-muted-foreground hover:text-foreground"
      }`}
    >
      <span className="inline-flex items-center gap-1">{value && <Check size={14} className="text-primary" aria-hidden="true" />}{label}</span>
    </button>
  );
}
