import { useRef, useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import TextField from "@/features/course/ui/TextField";
import InlineCode from "../ui/InlineCode";
import LabMissions from "../ui/LabMissions";
import { matchPage, routeOfPage, type PageRoute } from "./pages-router";

const FIRST_FILES = ["index.vue", "about.vue", "users/index.vue"];
const MAX_FILES = 8;

const FILE_EXAMPLES = [
  "users/[id].vue",
  "users/new.vue",
  "[...slug].vue",
  "(marketing)/campaign.vue",
].map((value) => ({ label: value, value }));

const URL_EXAMPLES = ["/users", "/users/42", "/users/new", "/docs/a/b"].map(
  (value) => ({ label: value, value }),
);

const toRoutes = (files: readonly string[]) =>
  files.flatMap((file): PageRoute[] => {
    const result = routeOfPage(file);
    return result.ok ? [result.route] : [];
  });

/** ファイル名を書くと、できるURLが出る。URLを書くと、開くファイルが分かる */
export default function PageRouteLab() {
  const [files, setFiles] = useState<readonly string[]>(FIRST_FILES);
  const [draft, setDraft] = useState("users/[id].vue");
  const [url, setUrl] = useState("/users");
  const [message, setMessage] = useState("");

  const preview = routeOfPage(draft);
  const routes = toRoutes(files);
  const match = matchPage(routes, url);
  const duplicated = preview.ok && files.includes(preview.route.file);
  const canAdd = preview.ok && !duplicated && files.length < MAX_FILES;

  const add = () => {
    if (!preview.ok || !canAdd) return;
    setFiles([...files, preview.route.file]);
    setMessage(`${preview.route.file}を置きました`);
  };
  const list = useRef<HTMLUListElement>(null);
  const remove = (file: string) => {
    // 押したボタンごと消えるので、フォーカスの場所を一覧に移しておく
    list.current?.focus();
    setFiles(files.filter((name) => name !== file));
    setMessage(`${file}を消しました`);
  };

  return (
    <LabFrame
      title="模擬: ファイル名から、URLが決まる"
      hint="app/pages/に置くファイルの名前を書くと、できるURLがその場で出ます。置いたあとに下の「開くURL」を変えると、どのファイルが使われるかが分かります。"
    >
      <LabMissions
        missions={[
          {
            id: "param",
            text: "`users/[id].vue`を置いて、`/users/42`を開く。`id`に`42`が入る",
            done: match?.route.file === "users/[id].vue",
          },
          {
            id: "static",
            text: "`users/new.vue`も置いて、`/users/new`を開く。`[id]`よりも、名前の決まったファイルが先に使われる",
            done:
              match?.route.file === "users/new.vue" &&
              files.includes("users/[id].vue"),
          },
          {
            id: "rest",
            text: "`[...slug].vue`を置いて、`/docs/a/b`を開く。`slug`に、分けた文字が並ぶ",
            done:
              match !== null &&
              Object.values(match.params).some(
                (value) => Array.isArray(value) && value.length > 1,
              ),
          },
        ]}
      />

      <div className="space-y-2 rounded-xl border border-border bg-card p-3">
        <TextField
          label="置くファイル（app/pages/より後ろ）"
          value={draft}
          onChange={setDraft}
          mono
        />
        <Choices
          label="ファイル名の例"
          items={FILE_EXAMPLES}
          value={draft}
          onPick={setDraft}
        />
        <div className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-2">
          <p className="min-w-0 flex-1 basis-48 break-words text-sm text-foreground">
            {preview.ok ? (
              <>
                できるURL{" "}
                <code className="font-mono font-bold">
                  {preview.route.path}
                </code>
                {duplicated && "（もう置いてあります）"}
              </>
            ) : (
              <>まだURLになりません。{preview.reason}</>
            )}
          </p>
          <button
            type="button"
            onClick={add}
            // disabledにすると、置いた直後にフォーカスの場所が失われる
            aria-disabled={!canAdd}
            className={SECONDARY_BUTTON}
          >
            このファイルを置く
          </button>
        </div>
      </div>

      <div className="space-y-2 rounded-xl border border-border bg-card p-3">
        <TextField label="開くURL" value={url} onChange={setUrl} mono />
        <Choices
          label="URLの例"
          items={URL_EXAMPLES}
          value={url}
          onPick={setUrl}
        />
        <p
          role="status"
          className="min-h-12 break-words text-sm leading-relaxed text-foreground"
        >
          {match ? (
            <>
              <code className="font-mono font-bold">{match.route.file}</code>
              が開きます。
              <br />
              route.paramsは{" "}
              <code className="font-mono">{JSON.stringify(match.params)}</code>
            </>
          ) : (
            <>
              合うファイルがありません。
              <br />
              404のページになります
            </>
          )}
        </p>
      </div>

      <div>
        <p className="mb-1 text-xs text-muted-foreground">
          app/pages/の中（{files.length}個）
        </p>
        <ul
          ref={list}
          tabIndex={-1}
          aria-label="app/pages/の中のファイル"
          className="min-h-60 space-y-1.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {routes.map(({ file, path }) => {
            const used = match?.route.file === file;
            return (
              <li
                key={file}
                className={`flex items-center gap-2 rounded-lg border bg-card pl-3 ${used ? "border-primary" : "border-border"}`}
              >
                <p className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 py-2 font-mono text-sm text-foreground">
                  <span className="min-w-0 break-all">{file}</span>
                  <ArrowRight
                    size={14}
                    role="img"
                    aria-label="のURLは"
                    className="shrink-0 text-muted-foreground"
                  />
                  <span className="min-w-0 break-all">{path}</span>
                  {used && (
                    <span className="font-sans text-xs font-bold text-primary">
                      いま開いている
                    </span>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => remove(file)}
                  aria-label={`${file}を消す`}
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
        <p role="status" className="sr-only">
          {message}
        </p>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        <InlineCode text="模擬です。Nuxtは動かさず、名前の決まりだけを再現しています。できるURLは、読みやすいように`:id()`の`()`を省いて書いています。同じ名前の`.vue`とフォルダを並べる入れ子のページは扱いません。" />
      </p>
    </LabFrame>
  );
}
