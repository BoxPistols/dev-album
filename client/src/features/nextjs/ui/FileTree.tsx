import { FileCode2, FolderOpen } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { treeOf, type TreeNode } from "../core/files";
import type { FilePlace, Problem } from "../core/types";
import PlaceMark from "./PlaceMark";

const ROW_HEIGHT = 36;
const MAX_ROWS = 8;

const rowsIn = (nodes: readonly TreeNode[]): number =>
  nodes.reduce((sum, node) => sum + 1 + (node.kind === "folder" ? rowsIn(node.children) : 0), 0);

/** はじめのファイルの数から決める、木の高さ。足しても変えず、下の編集欄を動かさない */
export function treeHeightOf(paths: readonly string[], hasRoom: boolean): number {
  const rows = rowsIn(treeOf(paths)) + (hasRoom ? 2 : 0);
  return Math.min(rows, MAX_ROWS) * ROW_HEIGHT + 8;
}

interface FileTreeProps {
  paths: readonly string[];
  places: Readonly<Record<string, FilePlace>>;
  /** はじめのコードから変えたファイル */
  changed: ReadonlySet<string>;
  problems: readonly Problem[];
  active: string;
  onOpen: (path: string) => void;
  height: number;
}

export default function FileTree({ paths, places, changed, problems, active, onOpen, height }: FileTreeProps) {
  const tree = useMemo(() => treeOf(paths), [paths]);
  const box = useRef<HTMLElement>(null);
  // 開いているファイルを、木の見えている範囲に入れる。動かすのは木の中だけで、ページは動かさない
  useEffect(() => {
    const row = box.current?.querySelector("[aria-current]")?.getBoundingClientRect();
    const view = box.current?.getBoundingClientRect();
    if (!box.current || !row || !view) return;
    if (row.bottom > view.bottom) box.current.scrollTop += row.bottom - view.bottom + 4;
    else if (row.top < view.top) box.current.scrollTop -= view.top - row.top + 4;
  }, [active]);
  const broken = new Set(problems.filter(({ warning }) => !warning).map(({ file }) => file));

  const list = (nodes: readonly TreeNode[], depth: number) => (
    <ul>
      {nodes.map((node) => (
        <li key={node.path}>
          {node.kind === "folder" ? (
            <>
              <p
                className="flex h-9 items-center gap-1.5 truncate pr-2 font-mono text-xs text-muted-foreground"
                style={{ paddingLeft: 8 + depth * 14 }}
              >
                <FolderOpen size={14} aria-hidden="true" className="shrink-0" />
                {node.name}
              </p>
              {list(node.children, depth + 1)}
            </>
          ) : (
            <button
              type="button"
              aria-current={node.path === active || undefined}
              onClick={() => onOpen(node.path)}
              className={`flex h-9 w-full items-center gap-1.5 pr-2 text-left font-mono text-xs text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
                node.path === active ? "bg-muted font-bold" : "hover:bg-background"
              }`}
              style={{ paddingLeft: 8 + depth * 14 }}
            >
              <FileCode2 size={14} aria-hidden="true" className="shrink-0" />
              <span className="min-w-0 flex-1 truncate">{node.name}</span>
              {broken.has(node.path) && (
                <span className="shrink-0 font-sans font-bold text-red-700 dark:text-red-300">要修正</span>
              )}
              {changed.has(node.path) && <span className="shrink-0 font-sans font-normal text-muted-foreground">変更</span>}
              {places[node.path] && <PlaceMark place={places[node.path]} />}
            </button>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <nav ref={box} aria-label="ファイル" className="overflow-y-auto py-1" style={{ height }}>
      {list(tree, 0)}
    </nav>
  );
}
