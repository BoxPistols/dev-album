import { useReducer } from "react";
import { FileCheck2, Globe, Hammer, RotateCcw, Server } from "lucide-react";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import LabFrame from "@/features/course/ui/LabFrame";
import LabMissions from "../ui/LabMissions";
import InlineCode from "../ui/InlineCode";
import {
  RENDER_MODES,
  renderReducer,
  startRendering,
  type Maker,
  type RenderEvent,
  type RenderMode,
  type RenderState,
} from "./rendering";

type States = Record<RenderMode, RenderState>;

const start = (): States => ({
  ssr: startRendering("ssr"),
  ssg: startRendering("ssg"),
  isr: startRendering("isr"),
  spa: startRendering("spa"),
});

/** 1つの操作を、4つの方式へ同時に当てる */
const reduceAll = (states: States, event: RenderEvent | "reset"): States =>
  event === "reset"
    ? start()
    : {
        ssr: renderReducer(states.ssr, event),
        ssg: renderReducer(states.ssg, event),
        isr: renderReducer(states.isr, event),
        spa: renderReducer(states.spa, event),
      };

const MAKERS: Record<Maker, { icon: typeof Server; label: string }> = {
  build: { icon: Hammer, label: "ビルドのとき" },
  server: { icon: Server, label: "いま、サーバーで" },
  cache: { icon: FileCheck2, label: "前に開かれたとき" },
  browser: { icon: Globe, label: "いま、ブラウザで" },
};

const htmlOf = ({ visit }: RenderState) =>
  !visit ? "—" : visit.html === null ? "空に近い" : `記事${visit.html}`;

function ModeCard({ id, state }: { id: RenderMode; state: RenderState }) {
  const mode = RENDER_MODES.find((item) => item.id === id)!;
  const { visit, article } = state;
  const maker = visit && MAKERS[visit.maker];
  return (
    <li className="space-y-1 rounded-xl border border-border bg-card px-3 py-2 text-foreground">
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-bold">{mode.label}</span>
        <code className="font-mono text-xs text-muted-foreground">
          {mode.rule}
        </code>
        {visit?.regenerated && (
          <span className="text-xs font-bold text-primary">裏で作り直した</span>
        )}
      </p>
      <dl className="grid grid-cols-[4.75rem_4rem_1fr] gap-x-2 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">届いたHTML</dt>
          <dd className="font-bold">{htmlOf(state)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">画面</dt>
          <dd className="font-bold">
            {visit ? `記事${visit.shown}` : "—"}
            {visit && visit.shown < article && (
              <span className="text-xs font-medium">（前）</span>
            )}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">作った時</dt>
          <dd className="flex min-h-10 items-start gap-1.5">
            {maker ? (
              <>
                <maker.icon
                  size={16}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-primary"
                />
                <span className="min-w-0">{maker.label}</span>
              </>
            ) : (
              "—"
            )}
          </dd>
        </div>
      </dl>
    </li>
  );
}

/** 記事を直してから開くと、4つの方式で何が届くかを並べて比べる */
export default function RenderingLab() {
  const [states, dispatch] = useReducer(reduceAll, null, start);
  const { ssr, ssg, isr, spa } = states;
  const event = (name: RenderEvent) => () => dispatch(name);
  const now = ssr.now;

  return (
    <LabFrame
      title="模擬: 直した記事は、いつ届くか"
      hint="同じ記事のページを、4つの方式で同時に公開しています。記事を直したり、時間を進めたりしてから開くと、届くHTMLとそれを作った時が、方式ごとに変わります。"
    >
      <LabMissions
        missions={[
          {
            id: "open",
            text: "「ページを開く」を押す。SPAだけは、最初に届くHTMLに記事が入っていない",
            done: spa.visit !== null,
          },
          {
            id: "stale",
            text: "続けて「記事を直す」を押し、もう1度開く。SSGとISRは、前の記事のまま",
            done:
              ssr.visit !== null &&
              ssr.visit.shown === ssr.article &&
              ssg.visit!.shown < ssg.article &&
              isr.visit!.shown < isr.article,
          },
          {
            id: "isr",
            text: "「60秒進める」を押してから、2回開く。ISRは1回目が前の記事、2回目から新しい記事になる",
            done:
              now > 0 &&
              isr.article > 1 &&
              isr.visit?.maker === "cache" &&
              isr.visit.shown === isr.article,
          },
          {
            id: "build",
            text: "「ビルドし直す」を押してから開く。SSGにも、直した記事が届く",
            done: ssg.article > 1 && ssg.visit?.shown === ssg.article,
          },
        ]}
      />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={event("open")}
          className={PRIMARY_BUTTON}
        >
          ページを開く
        </button>
        <button
          type="button"
          onClick={event("edit")}
          className={SECONDARY_BUTTON}
        >
          記事を直す
        </button>
        <button
          type="button"
          onClick={event("wait")}
          className={SECONDARY_BUTTON}
        >
          60秒進める
        </button>
        <button
          type="button"
          onClick={event("build")}
          className={SECONDARY_BUTTON}
        >
          ビルドし直す
        </button>
        <button
          type="button"
          onClick={() => dispatch("reset")}
          className={SECONDARY_BUTTON}
        >
          <RotateCcw size={14} aria-hidden="true" />
          はじめから
        </button>
      </div>
      <div role="status">
        <p className="text-sm font-bold text-foreground">
          いまの記事は、記事{ssr.article}。はじめのビルドから{now}秒
        </p>
        {ssr.visit && (
          <p className="sr-only">
            届いたHTML:{" "}
            {RENDER_MODES.map(
              ({ id, label }) => `${label}は${htmlOf(states[id])}`,
            ).join("、")}
          </p>
        )}
      </div>

      <ul className="grid gap-2 lg:grid-cols-2">
        {RENDER_MODES.map(({ id }) => (
          <ModeCard key={id} id={id} state={states[id]} />
        ))}
      </ul>

      <p className="text-xs leading-relaxed text-muted-foreground">
        <InlineCode text="模擬です。サーバーもビルドも動かさず、決まりだけを再現しています。SSRで返したHTMLも、この後ブラウザがハイドレーションをしますが、図では省いています。ISRの作り直しは、公開先のサービスが対応している場合の動きです。" />
      </p>
    </LabFrame>
  );
}
