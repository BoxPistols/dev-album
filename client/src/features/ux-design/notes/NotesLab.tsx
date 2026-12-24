import { useState } from "react";
import { Eye, MessageCircleQuestion, RotateCcw } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import Verdict from "@/features/course/ui/Verdict";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import CheckField from "../ui/CheckField";
import UxLab from "../ui/UxLab";
import { useFocusAfterSwap } from "../ui/useFocusAfterSwap";
import {
  CLAIMS,
  KIND_LABEL,
  MEMOS,
  supports,
  type Claim,
  type Kind,
} from "./memos";

const FACTS = MEMOS.filter(({ kind }) => kind === "fact");
const ICON = { fact: Eye, guess: MessageCircleQuestion } as const;

/** 分け終えたメモの置き場 */
function Pile({ kind, answered }: { kind: Kind; answered: number }) {
  const Icon = ICON[kind];
  const memos = MEMOS.slice(0, answered).filter((memo) => memo.kind === kind);
  return (
    <div className="min-h-56 rounded-lg border border-border bg-card p-3">
      <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-foreground">
        <Icon size={16} aria-hidden="true" className="text-muted-foreground" />
        {KIND_LABEL[kind]}（{memos.length}）
      </p>
      <ul className="space-y-1.5 text-xs leading-relaxed text-foreground">
        {memos.map(({ id, text }) => (
          <li key={id}>{text}</li>
        ))}
      </ul>
    </div>
  );
}

/** 解釈を1つ選び、支えになる事実をそろえる */
function ClaimCheck({ onSupported }: { onSupported: () => void }) {
  const [claim, setClaim] = useState<Claim>(CLAIMS[0]);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const { missing, unrelated } = supports(claim, picked);
  const supported = missing === 0 && unrelated === 0;

  const toggle = (id: string, on: boolean) => {
    const next = new Set(picked);
    if (on) next.add(id);
    else next.delete(id);
    setPicked(next);
    const result = supports(claim, next);
    if (result.missing === 0 && result.unrelated === 0) onSupported();
  };

  return (
    <div className="space-y-3">
      <Choices
        label="支えたい解釈"
        showLabel
        items={CLAIMS.map((value) => ({ label: value.text, value }))}
        value={claim}
        onPick={(value) => {
          setClaim(value);
          setPicked(new Set());
        }}
      />
      <fieldset className="grid gap-2 @lg:grid-cols-2">
        <legend className="mb-1 text-xs text-muted-foreground">
          支えになる事実を、あるだけ選ぶ
        </legend>
        {FACTS.map(({ id, text }) => (
          <CheckField
            key={id}
            label={text}
            checked={picked.has(id)}
            onChange={(on) => toggle(id, on)}
          />
        ))}
      </fieldset>
      <div
        role="status"
        className="min-h-28 text-sm leading-relaxed text-foreground"
      >
        {picked.size === 0 ? (
          <p className="text-muted-foreground">
            選ぶと、支えが足りているかを返します。
          </p>
        ) : supported ? (
          <>
            <Verdict ok>事実で支えられた解釈になりました。</Verdict>
            <p className="mt-1">
              ただし、同じ事実から「{claim.other}
              」とも読めます。どちらかは、{claim.ask}と聞くと確かめられます。
            </p>
          </>
        ) : (
          <p>
            {unrelated > 0 && `この解釈と直接つながらない事実が${unrelated}つ`}
            {unrelated > 0 && missing > 0 && "、"}
            {missing > 0 && `支えになる事実があと${missing}つ`}あります。
          </p>
        )}
      </div>
    </div>
  );
}

/** 観察メモを事実と解釈に分け、解釈を事実で支える */
export default function NotesLab() {
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState<Kind | null>(null);
  const [correct, setCorrect] = useState(0);
  const [supported, setSupported] = useState(false);
  const memo = MEMOS.at(step);
  const answered = step + (answer ? 1 : 0);
  // メモと結果が入れ替わるとボタンも消えるので、新しく出た文へ移す
  const opening = useFocusAfterSwap<HTMLParagraphElement>(memo === undefined);

  const reply = (kind: Kind) => {
    if (!memo || answer) return;
    setAnswer(kind);
    if (kind === memo.kind) setCorrect(correct + 1);
  };

  return (
    <UxLab
      title="観察メモを、事実と解釈に分ける"
      hint="予約アプリを使う人を見ながら書いたメモです。録画や録音で確かめられるものは事実、見た人の考えが入ったものは解釈に分けます。"
      missions={[
        {
          text: "8枚のメモを、全部分ける",
          met: answered === MEMOS.length,
        },
        {
          text: "解釈を1つ選び、支えになる事実をそろえる",
          met: supported,
        },
      ]}
      note="メモは作例です。解釈が悪いわけではありません。分けて書いておくと、あとで別の読み方ができます。"
    >
      <div className="flex min-h-84 flex-col rounded-lg @md:min-h-64 border border-border bg-background p-4">
        {memo ? (
          <>
            <p className="text-xs text-muted-foreground">
              メモ {step + 1} / {MEMOS.length}
            </p>
            <p
              ref={opening}
              tabIndex={-1}
              className="mt-1 min-h-14 text-lg font-bold leading-snug text-foreground focus:outline-none"
            >
              {memo.text}
            </p>
            <div className="mt-3 flex gap-2">
              {(["fact", "guess"] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={answer === kind}
                  aria-disabled={answer !== null}
                  onClick={() => reply(kind)}
                  className={`${SECONDARY_BUTTON} flex-1 aria-pressed:border-primary aria-pressed:font-bold`}
                >
                  {KIND_LABEL[kind]}
                </button>
              ))}
            </div>
            <div role="status" className="mt-3 flex-1">
              {answer && (
                <>
                  <Verdict ok={answer === memo.kind}>
                    これは{KIND_LABEL[memo.kind]}です
                  </Verdict>
                  <p className="mt-1 text-sm leading-relaxed text-foreground">
                    {memo.why}
                  </p>
                </>
              )}
            </div>
            <button
              type="button"
              aria-disabled={answer === null}
              onClick={() => {
                if (!answer) return;
                setAnswer(null);
                setStep(step + 1);
              }}
              className={`${PRIMARY_BUTTON} mt-3 self-start`}
            >
              {step + 1 < MEMOS.length ? "次のメモ" : "結果を見る"}
            </button>
          </>
        ) : (
          <>
            <p
              ref={opening}
              tabIndex={-1}
              className="text-lg font-bold text-foreground focus:outline-none"
            >
              8枚のうち{correct}枚を、最初の判断で分けられました。
            </p>
            <p className="mt-1 text-sm leading-relaxed text-foreground">
              下の「解釈」の列は、どれもそれらしく読めます。でも、確かめられるのは「事実」の列だけです。
            </p>
            <button
              type="button"
              onClick={() => {
                setStep(0);
                setAnswer(null);
                setCorrect(0);
              }}
              className={`${SECONDARY_BUTTON} mt-4 self-start`}
            >
              <RotateCcw size={16} aria-hidden="true" />
              もう一度分ける
            </button>
          </>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Pile kind="fact" answered={answered} />
        <Pile kind="guess" answered={answered} />
      </div>
      {answered === MEMOS.length || supported ? (
        <ClaimCheck onSupported={() => setSupported(true)} />
      ) : (
        <p className="rounded-lg border border-dashed border-border p-3 text-sm leading-relaxed text-muted-foreground">
          メモを全部分けると、ここで、解釈を事実で支える練習ができます。
        </p>
      )}
    </UxLab>
  );
}
