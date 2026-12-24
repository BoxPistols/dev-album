import { RotateCcw } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import LabFrame from "@/features/course/ui/LabFrame";
import FileTree from "../ui/FileTree";
import InlineCode from "../ui/InlineCode";
import Missions from "../ui/Missions";
import { NEWS, NEWS_ROOM, PANE } from "../ui/styles";
import { SETUP_MISSIONS } from "./missions";
import { isPicture, roleOf } from "./roles";
import recorded from "./scaffold.json";
import {
  changeBetween,
  commandFor,
  DEFAULTS,
  describeChange,
  filesFor,
  QUESTIONS,
  stillOpen,
  type Answers,
  type Question,
  type Scaffold,
} from "./scaffold";

const scaffold: Scaffold = recorded;
const START = filesFor(DEFAULTS, scaffold);

function Ask({ question, value, onPick }: { question: Question; value: string; onPick: (value: string) => void }) {
  const name = useId();
  const { label, asked, options } = question;
  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-bold text-foreground">{label}</legend>
      <p lang="en" className="mb-1.5 text-xs leading-relaxed text-muted-foreground">
        <InlineCode text={asked} />
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm text-foreground has-[:checked]:border-primary has-[:checked]:font-bold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary"
          >
            <input
              type="radio"
              name={name}
              checked={option.value === value}
              onChange={() => onPick(option.value)}
              className="h-4 w-4 shrink-0 accent-primary"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** create-next-appの質問に答えると、できるファイルの木が変わる枠 */
export default function SetupLab() {
  const [answers, setAnswers] = useState<Answers>(DEFAULTS);
  const [open, setOpen] = useState("app/page.tsx");
  const [news, setNews] = useState("");
  const [achieved, setAchieved] = useState<ReadonlySet<string>>(new Set());
  const files = useMemo(() => filesFor(answers, scaffold), [answers]);
  const paths = Object.keys(files);
  const { added, rewritten } = changeBetween(START, files);

  const show = (next: Answers, path: string) => {
    setAnswers(next);
    setOpen(path);
    const done = SETUP_MISSIONS.filter((mission) => mission.done({ answers: next, open: path })).map(({ id }) => id);
    if (done.length > 0) setAchieved((current) => new Set([...current, ...done]));
  };
  const answer = (next: Answers) => {
    const made = filesFor(next, scaffold);
    setNews(describeChange(changeBetween(files, made)));
    show(next, stillOpen(open, made));
  };

  return (
    <LabFrame
      title="質問に答えて、できるファイルを見る"
      hint={<InlineCode text={`\`create-next-app\` ${scaffold.version}が、それぞれの答えで実際に作るファイルを並べます。答えを変えて、木と中身の変わり方を見比べます。`} />}
    >
      <Missions missions={SETUP_MISSIONS} achieved={achieved} />
      <div className="grid gap-3 lg:grid-cols-2">
        <div className={`space-y-4 rounded-xl border border-border bg-card p-3 ${NEWS_ROOM}`}>
          {QUESTIONS.map((question) => (
            <Ask
              key={question.id}
              question={question}
              value={answers[question.id]}
              onPick={(value) => answer({ ...answers, [question.id]: value })}
            />
          ))}
          <button type="button" onClick={() => answer(DEFAULTS)} className={SECONDARY_BUTTON}>
            <RotateCcw size={16} aria-hidden="true" />
            おすすめの既定に戻す
          </button>
          <p role="status" className={NEWS}>
            {news || "答えを変えると、増えたファイルと変わったファイルをここに出します。"}
          </p>
        </div>
        <div className="min-w-0 space-y-3">
          <section aria-label="できるファイル" className={PANE}>
            <p className="flex min-h-10 items-center border-b border-border px-3 text-xs font-bold text-foreground">
              my-app/（{paths.length}個のファイル）
            </p>
            <FileTree
              paths={paths}
              places={{}}
              changed={new Set([...added, ...rewritten])}
              problems={[]}
              active={open}
              onOpen={(path) => show(answers, path)}
              height={420}
            />
            <p className="border-t border-border px-3 py-2 text-xs leading-relaxed text-muted-foreground">
              「変更」の印は、おすすめの既定と中身が違うファイルに付きます。
            </p>
          </section>
          <section aria-label={`${open}の役割と中身`} className={PANE}>
            <div className="min-h-24 border-b border-border px-3 py-2">
              <p className="break-all font-mono text-xs font-bold text-foreground">{open}</p>
              <p className="mt-1 text-xs leading-relaxed text-foreground">
                <InlineCode text={roleOf(open)} />
              </p>
            </div>
            <pre
              tabIndex={0}
              aria-label={`${open}の中身`}
              className="h-72 overflow-auto bg-background p-3 font-mono text-xs leading-relaxed text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
            >
              {isPicture(open) ? "（絵のファイルです）" : files[open]}
            </pre>
          </section>
        </div>
      </div>
      <div>
        <p className="text-xs font-bold text-foreground">同じ答えを、質問なしで渡すコマンド</p>
        <p className="mt-1 min-h-30 break-words rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs leading-relaxed text-foreground sm:min-h-14">
          {commandFor(answers)}
        </p>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        本物は、このほかに「おすすめの既定を使うか」「<code>@/</code>の名前を変えるか」「AIの道具に報告の下書きを許すか」も聞きます。ここでは質問を減らし、あとの2つはNoで作りました。
        本物でおすすめの既定を選ぶと、報告の下書きはYesになり、<code>next.config.ts</code>に<code>{"experimental: { agentFeedback: true }"}</code>が加わります。上のコマンドではNoです。インストールのあとは、
        <code>node_modules/</code>と<code>package-lock.json</code>も増えます。
      </p>
    </LabFrame>
  );
}
