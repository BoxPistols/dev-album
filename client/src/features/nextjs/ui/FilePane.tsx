import { FilePlus2, Pencil, Trash2, Undo2 } from "lucide-react";
import { useMemo, useState } from "react";
import { removeFile, renameFile, templateFor } from "../core/files";
import type { LabState, NextSample } from "../core/types";
import CodeEditor from "./CodeEditor";
import FileForm from "./FileForm";
import FileTree, { treeHeightOf } from "./FileTree";
import PlaceMark from "./PlaceMark";
import { PANE, TEXT_BUTTON } from "./styles";
import type { Files } from "./useLab";

/** 書き換えても変えない、編集欄の高さ（px） */
const EDITOR_HEIGHT = 400;

interface FilePaneProps {
  sample: Pick<NextSample, "files" | "answer" | "manageFiles" | "templates">;
  files: Files;
  onFiles: (files: Files) => void;
  active: string;
  onActivate: (path: string) => void;
  state: Pick<LabState, "places" | "problems">;
}

/** 仮想のプロジェクト。上に木、下に編集欄 */
export default function FilePane({ sample, files, onFiles, active, onActivate, state }: FilePaneProps) {
  const [form, setForm] = useState<"add" | "rename" | null>(null);
  const [removed, setRemoved] = useState<{ path: string; code: string } | null>(null);
  const paths = useMemo(() => Object.keys(files), [files]);
  const height = useMemo(
    () => treeHeightOf(Object.keys(sample.files), sample.manageFiles === true),
    [sample],
  );
  const changed = new Set(paths.filter((path) => files[path] !== sample.files[path]));
  const wrong = state.problems.find(({ file }) => file === active);

  const submit = (path: string) => {
    const template = sample.templates?.find((item) => item.path === path);
    onFiles(form === "rename" ? renameFile(files, active, path) : { ...files, [path]: template?.code ?? templateFor(path) });
    onActivate(path);
    setForm(null);
    setRemoved(null);
  };

  const remove = () => {
    const next = removeFile(files, active);
    setRemoved({ path: active, code: files[active] });
    onFiles(next);
    onActivate(Object.keys(next)[0]);
  };

  return (
    <section aria-label="プロジェクトのファイル" className={PANE}>
      <FileTree
        paths={paths}
        places={state.places}
        changed={changed}
        problems={state.problems}
        active={active}
        onOpen={onActivate}
        height={height}
      />
      {sample.manageFiles && (
        <div className="flex min-h-12 flex-wrap items-center border-t border-border bg-muted px-1">
          <button type="button" aria-expanded={form === "add"} onClick={() => setForm(form === "add" ? null : "add")} className={TEXT_BUTTON}>
            <FilePlus2 size={14} aria-hidden="true" />
            ファイルを足す
          </button>
          <button type="button" aria-expanded={form === "rename"} onClick={() => setForm(form === "rename" ? null : "rename")} className={TEXT_BUTTON}>
            <Pencil size={14} aria-hidden="true" />
            名前を変える
          </button>
          <button type="button" aria-disabled={paths.length < 2} onClick={() => paths.length > 1 && remove()} className={TEXT_BUTTON}>
            <Trash2 size={14} aria-hidden="true" />
            消す
          </button>
        </div>
      )}
      {form && (
        <FileForm
          key={form === "rename" ? active : "add"}
          from={form === "rename" ? active : ""}
          files={files}
          templates={sample.templates ?? []}
          onSubmit={submit}
          onCancel={() => setForm(null)}
        />
      )}
      <div role="status">
        {removed && !(removed.path in files) && (
          <p className="flex flex-wrap items-center gap-x-2 border-t border-border bg-muted px-3 text-xs text-foreground">
            <span className="min-w-0 break-all font-mono">{removed.path}</span>を消しました
            <button
              type="button"
              onClick={() => {
                onFiles({ ...files, [removed.path]: removed.code });
                onActivate(removed.path);
                setRemoved(null);
              }}
              className={TEXT_BUTTON}
            >
              <Undo2 size={14} aria-hidden="true" />
              戻す
            </button>
          </p>
        )}
      </div>
      <div className="flex min-h-10 items-center justify-between gap-2 border-y border-border px-3">
        <p className="min-w-0 truncate font-mono text-xs font-bold text-foreground">{active}</p>
        {state.places[active] && <PlaceMark place={state.places[active]} />}
      </div>
      <CodeEditor
        file={active}
        code={files[active] ?? ""}
        onChange={(code) => onFiles({ ...files, [active]: code })}
        initialCode={sample.files[active]}
        answer={sample.answer[active]}
        wrongLine={wrong?.line}
        height={EDITOR_HEIGHT}
      />
    </section>
  );
}
