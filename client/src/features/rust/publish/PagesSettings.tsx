import { useId, useState } from "react";
import { ChevronRight } from "lucide-react";
import LabFrame from "@/features/course/ui/LabFrame";
import Verdict from "@/features/course/ui/Verdict";
import { PRIMARY_BUTTON } from "@/features/course/ui/buttons";

const SOURCES = ["Deploy from a branch", "GitHub Actions"];
const BRANCHES = ["None", "main"];
const FOLDERS = ["/ (root)", "/docs"];

const INITIAL = {
  source: SOURCES[0],
  branch: BRANCHES[0],
  folder: FOLDERS[0],
};
type Settings = typeof INITIAL;

function judge({ source, branch, folder }: Settings) {
  if (source !== "Deploy from a branch") {
    return {
      ok: false,
      text: "GitHub Actionsは、公開までの手順を自分で書く方法です。このアプリは、できあがったファイルを送ってあるので使いません",
    };
  }
  if (branch === "None") {
    return {
      ok: false,
      text: "ブランチを選んでいないので、公開は始まりません",
    };
  }
  if (folder !== "/docs") {
    return {
      ok: false,
      text: "index.htmlはdocsの中にあるので、URLを開くと404（ページが見つからない）になります",
    };
  }
  return {
    ok: true,
    text: "公開が始まります。実際の画面でも、同じように選んでSaveを押します",
  };
}

function Choice({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="min-w-0 flex-1 basis-40">
      <label htmlFor={id} className="mb-1 block text-xs text-muted-foreground">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </div>
  );
}

/** GitHubの設定画面を模した図。選んだ組み合わせで、公開がどうなるかを試す */
export default function PagesSettings() {
  const [settings, setSettings] = useState(INITIAL);
  const [result, setResult] = useState<ReturnType<typeof judge> | null>(null);

  const change = (next: Partial<Settings>) => {
    setSettings({ ...settings, ...next });
    setResult(null);
  };

  return (
    <LabFrame
      title="GitHub Pagesの設定を試す"
      hint="選んでSaveを押すと、その設定で公開がどうなるかが分かります。実際の画面は、並びや言葉が変わることがあります。"
    >
      <div className="space-y-4 rounded-xl border border-border bg-card p-4">
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          Settings
          <ChevronRight size={14} aria-hidden="true" />
          Pages
        </p>
        <p className="text-base font-bold text-foreground">
          Build and deployment
        </p>
        <div className="space-y-2">
          <p className="text-sm font-bold text-foreground">Source</p>
          <Choice
            label="公開のしかた"
            options={SOURCES}
            value={settings.source}
            onChange={(source) => change({ source })}
          />
        </div>
        {settings.source === SOURCES[0] && (
          <div className="space-y-2">
            <p className="text-sm font-bold text-foreground">Branch</p>
            <div className="flex flex-wrap gap-3">
              <Choice
                label="公開するブランチ"
                options={BRANCHES}
                value={settings.branch}
                onChange={(branch) => change({ branch })}
              />
              <Choice
                label="その中の、公開するフォルダ"
                options={FOLDERS}
                value={settings.folder}
                onChange={(folder) => change({ folder })}
              />
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={() => setResult(judge(settings))}
          className={PRIMARY_BUTTON}
        >
          Save
        </button>
      </div>
      <div role="status">
        {result ? (
          <Verdict ok={result.ok}>{result.text}</Verdict>
        ) : (
          <p className="text-sm text-muted-foreground">
            Saveを押すと、ここに結果が出ます
          </p>
        )}
      </div>
    </LabFrame>
  );
}
