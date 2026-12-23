import { useId, type ReactNode } from "react";
import { CHOICE_ROW } from "@/features/course/ui/buttons";
import LabFrame from "@/features/course/ui/LabFrame";
import TextField from "@/features/course/ui/TextField";
import Verdict from "@/features/course/ui/Verdict";
import { isInvalid, siteOf, type Names } from "./site";

const VIA = [
  { value: "ssh", label: "SSH（鍵をGitHubに登録してある）" },
  { value: "https", label: "HTTPS（GitHub CLIなどでサインインしてある）" },
] as const;

/** URLのうち、入力した名前が入るところ */
function Part({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block max-w-full break-words rounded bg-primary/10 px-1 text-primary">
      {children}
    </span>
  );
}

/** ユーザー名とリポジトリ名から、公開されるURLが決まる様子を見る */
export default function UrlBuilder({
  names,
  onChange,
}: {
  names: Names;
  onChange: (names: Names) => void;
}) {
  const group = useId();
  const { owner, folder } = siteOf(names);
  return (
    <LabFrame
      title="公開されるURL"
      hint="GitHubのユーザー名とリポジトリ名を入れると、URLが決まります。下のコマンドにも、同じ名前が入ります。"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <TextField
          label="GitHubのユーザー名"
          value={names.owner}
          onChange={(value) => onChange({ ...names, owner: value })}
          mono
        />
        <TextField
          label="リポジトリ名"
          value={names.repo}
          onChange={(value) => onChange({ ...names, repo: value })}
          mono
        />
      </div>
      <div role="status" className="space-y-2">
        <p className="break-words rounded-lg border border-border bg-card p-4 font-mono text-base font-bold leading-relaxed text-foreground md:text-lg">
          https://<Part>{owner.toLowerCase()}</Part>.github.io/
          {folder && (
            <>
              <Part>{folder}</Part>/
            </>
          )}
        </p>
        {isInvalid(names, "owner") && (
          <Verdict ok={false}>
            ユーザー名に使えるのは、英数字とハイフンです
          </Verdict>
        )}
        {isInvalid(names, "repo") && (
          <Verdict ok={false}>
            リポジトリ名に使えるのは、英数字とハイフン・アンダースコア・ドットです
          </Verdict>
        )}
      </div>
      <fieldset>
        <legend className="mb-2 text-xs text-muted-foreground">
          GitHubへのつなぎ方（下のコマンドの送り先が変わります）
        </legend>
        <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
          {VIA.map(({ value, label }) => (
            <label key={value} className={CHOICE_ROW}>
              <input
                type="radio"
                name={group}
                checked={names.via === value}
                onChange={() => onChange({ ...names, via: value })}
                className="accent-primary"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
    </LabFrame>
  );
}
