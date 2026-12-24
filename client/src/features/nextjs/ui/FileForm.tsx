import { useId, useState } from "react";
import { checkPath, effectOf, tidyPath } from "../core/files";
import type { FileTemplate } from "../core/types";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import { CHIP, FIELD } from "./styles";
import type { Files } from "./useLab";

interface FileFormProps {
  /** 名前を変えるときの、いまの名前。足すときは空 */
  from: string;
  files: Files;
  templates: readonly FileTemplate[];
  onSubmit: (path: string) => void;
  onCancel: () => void;
}

/** ファイルを足す・名前を変える欄。そのファイルで何が起きるかを、足す前に伝える */
export default function FileForm({ from, files, templates, onSubmit, onCancel }: FileFormProps) {
  const id = useId();
  const [text, setText] = useState(from || "app/");
  const path = tidyPath(text);
  const problem = checkPath(path, files);
  const waiting = path === from || path.endsWith("/");
  const left = templates.filter((template) => !(template.path in files));
  const label = from ? "新しい名前" : "足すファイルの名前";
  return (
    <form
      className="space-y-2 border-t border-border bg-muted p-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!problem) onSubmit(path);
      }}
    >
      <label htmlFor={id} className="block text-xs font-bold text-foreground">
        {label}（フォルダから書く）
      </label>
      <input
        id={id}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && onCancel()}
        autoFocus
        aria-describedby={`${id}-effect`}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        className={`${FIELD} min-h-11 w-full text-base sm:text-sm`}
      />
      {!from && left.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">例</span>
          {left.map((template) => (
            <button key={template.path} type="button" onClick={() => setText(template.path)} className={CHIP}>
              {template.path}
            </button>
          ))}
        </div>
      )}
      <p id={`${id}-effect`} role="status" className="min-h-10 text-xs leading-relaxed text-foreground">
        {waiting ? "フォルダの名前がURLになります（例: app/about/page.tsx）" : (problem ?? effectOf(path, files))}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="submit" aria-disabled={problem !== null} className={PRIMARY_BUTTON}>
          {from ? "名前を変える" : "足す"}
        </button>
        <button type="button" onClick={onCancel} className={SECONDARY_BUTTON}>
          やめる
        </button>
      </div>
    </form>
  );
}
