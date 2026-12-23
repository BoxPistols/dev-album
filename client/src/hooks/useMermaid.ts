import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/contexts/ThemeContext";

// mermaid は重い（数百 KB）ため、必要になったときだけ動的 import する。
// モジュールは一度だけ読み込んでキャッシュする。
type MermaidModule = (typeof import("mermaid"))["default"];
let mermaidPromise: Promise<MermaidModule> | null = null;

function loadMermaid(): Promise<MermaidModule> {
  if (!mermaidPromise) {
    mermaidPromise = import("mermaid").then((m) => m.default);
  }
  return mermaidPromise;
}

// レンダリングごとに一意な id を発番する（mermaid.render の要件）。
let renderSeq = 0;

// 描いた図を、配色とソースの組で覚える。開き直したページで、はじめから図の高さで出すため。
// あとから図の分だけ伸びると、ブラウザの「戻る」で、読んでいた位置に戻らない
const drawn = new Map<string, string>();

interface UseMermaidResult {
  svg: string;
  error: string | null;
  loading: boolean;
}

/**
 * Mermaid のソースを SVG 文字列に変換する副作用フック。
 * テーマ（light / dark / dark-soft）に追従して再レンダリングする。
 */
export function useMermaid(code: string): UseMermaidResult {
  const { theme } = useTheme();
  const key = `${theme}\n${code}`;
  const [svg, setSvg] = useState(() => drawn.get(key) ?? "");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(() => !drawn.has(key));
  // 直近のレンダリング要求だけを反映するためのトークン。
  const tokenRef = useRef(0);

  useEffect(() => {
    const token = ++tokenRef.current;
    let cancelled = false;
    setError(null);

    const known = drawn.get(key);
    if (known !== undefined) {
      setSvg(known);
      setLoading(false);
      return;
    }
    setLoading(true);

    loadMermaid()
      .then(async (mermaid) => {
        // dark / dark-soft はどちらも暗色系なので mermaid の dark テーマを使う。
        const mermaidTheme = theme === "light" ? "default" : "dark";
        mermaid.initialize({
          startOnLoad: false,
          theme: mermaidTheme,
          securityLevel: "strict",
          fontFamily: "inherit",
          // dark テーマ既定のエッジラベルは #cccccc / #585858 で 4.43:1（AA 未達）。
          // 背景だけ暗くして 5.52:1 にする（実測値）。
          themeVariables:
            mermaidTheme === "dark" ? { edgeLabelBackground: "#4a4a4a" } : {},
        });
        const id = `mermaid-${token}-${++renderSeq}`;
        const { svg: rendered } = await mermaid.render(id, code);
        if (!cancelled && token === tokenRef.current) {
          // Webフォントが届く前に描いた図は、文字の幅が合わないので使い回さない
          if (document.fonts.status === "loaded") drawn.set(key, rendered);
          setSvg(rendered);
          setLoading(false);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled && token === tokenRef.current) {
          setError(e instanceof Error ? e.message : "図の描画に失敗しました");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [code, theme, key]);

  return { svg, error, loading };
}
