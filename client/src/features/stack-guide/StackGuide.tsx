import { ArrowRight, Check } from "lucide-react";
import { IconItem, PageLink } from "@/features/course/ui/parts";
import { toSlug } from "@/hooks/useAutoHeadingIds";
import CompareBars from "./CompareBars";
import {
  STACK_GUIDES,
  type StackGuide as Guide,
  type StackGuideId,
} from "./guides";
import { japanOf, npmDownloads, TRENDS, usageOf } from "./trends";
import UsageChart from "./UsageChart";

const HEADING = "mb-4 text-lg md:text-xl font-bold text-foreground";
const CARD = "min-w-0 rounded-xl border border-border bg-card p-4 md:p-6";
const ICON = "mt-1 shrink-0 text-primary";
const NPM_NAMES: Record<string, string> = {
  three: "Three.js",
  "pixi.js": "PixiJS（2D）",
  "@babylonjs/core": "Babylon.js（3D）",
};

const ROW =
  "grid gap-x-6 gap-y-1 border-t border-border py-4 text-sm leading-relaxed first:border-t-0 last:pb-0";

/** この講座の技術が合う場面と、その理由 */
function Fit({ want, reason }: Guide["fits"][number]) {
  return (
    <li className={`${ROW} lg:grid-cols-[minmax(0,9fr)_minmax(0,7fr)]`}>
      <p className="flex items-start gap-2 font-bold text-foreground">
        <Check size={16} aria-hidden="true" className={ICON} />
        {want}
      </p>
      <p className="pl-6 text-muted-foreground lg:pl-0">{reason}</p>
    </li>
  );
}

/** 別の技術を選ぶ場面と、選ぶ技術と、その理由 */
function Other({
  want,
  pick,
  href,
  linked = pick,
  reason,
}: Guide["others"][number]) {
  const [before, after] = pick.split(linked);
  return (
    <li
      className={`${ROW} lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,7fr)]`}
    >
      <p className="font-bold text-foreground">{want}</p>
      <p className="flex items-start gap-2 font-bold text-foreground">
        <ArrowRight size={16} aria-hidden="true" className={ICON} />
        <span className="min-w-0">
          <span className="sr-only">選ぶ技術: </span>
          {href ? (
            <>
              {before}
              <PageLink href={href}>{linked}</PageLink>
              {after}
            </>
          ) : (
            pick
          )}
        </span>
      </p>
      <p className="pl-6 text-muted-foreground lg:pl-0">{reason}</p>
    </li>
  );
}

/** 取得回数を、万か億の単位で書く */
function toTimes(count: number): string {
  return count >= 100_000_000
    ? `約${(count / 100_000_000).toFixed(1)}億回`
    : `約${Math.round(count / 10_000)}万回`;
}

function Demand({ guide }: { guide: Guide }) {
  const { usage, japan, npm } = guide;
  const { from, to, quarter } = TRENDS.japan;
  const [year, month] = TRENDS.npm.month.split("-");
  return (
    <>
      <p className="mb-4 max-w-3xl text-sm leading-relaxed text-muted-foreground md:text-base">
        {guide.reading}
      </p>
      {usage && japan && (
        <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
          <div className={CARD}>
            <UsageChart
              usage={usage}
              caption="この1年の開発で使った人の割合（世界の調査）"
            />
          </div>
          <div className={CARD}>
            <CompareBars
              caption={`日本の公開リポジトリに書いた人は、${to - from}年で何倍になったか`}
              rows={japanOf(japan).map(({ name, before, after, times }) => ({
                name,
                size: times,
                value: `${times.toFixed(1)}倍`,
                detail: `${before.toLocaleString("en-US")}人から${after.toLocaleString("en-US")}人`,
              }))}
            />
          </div>
        </div>
      )}
      {npm && (
        <div className={`${CARD} max-w-3xl`}>
          <CompareBars
            caption={`npmから取得された回数（${year}年${Number(month)}月）`}
            rows={npmDownloads().map(({ name, count }) => ({
              name: NPM_NAMES[name],
              size: count,
              value: toTimes(count),
            }))}
          />
        </div>
      )}
      {usage && (
        <ul className="mt-4 list-disc space-y-1 pl-5 text-xs leading-relaxed text-muted-foreground">
          <li>
            割合は、Stack Overflowの調査で「
            {usage.of === "languages" ? "言語" : "Webの技術"}
            」の質問に答えた人のうち、この1年に本格的な開発で使ったと答えた人の値です。
            {TRENDS.surveyYear}年は
            {usageOf(usage).respondents.toLocaleString("en-US")}
            人が答えました。答える人の数と顔ぶれは、年ごとに変わります。
            {(usage.items as readonly string[]).includes("PHP") &&
              "2022年のPHPは、2026年版の一覧表に別の技術の値が入っているため、当時の結果（20.9%）に直しました。"}
            データはStack Exchange Inc.のもので、ODbL 1.0で公開されています。
          </li>
          <li>
            日本の人数は、GitHubの公開リポジトリのうち、その言語を含むものにpushした人の数です（
            {from}年と{to}年の{quarter * 3 - 2}〜{quarter * 3}
            月）。会社の中だけのコードは入りません。どの言語も増えているので、倍率は言語どうしで比べてください。
          </li>
        </ul>
      )}
    </>
  );
}

/** 講座の1ページ目に置く、技術の選び方。中身はguides.ts、決まりはspecs/stack-guide.md */
export default function StackGuide({ id }: { id: StackGuideId }) {
  const guide: Guide = STACK_GUIDES[id];
  const heading = `なぜ${guide.name}なのか`;
  // サイト内の検索は、見出しの文字から作った#へ送る
  const anchor = toSlug(heading);
  return (
    <section aria-labelledby={anchor} className="space-y-10 text-left">
      <div>
        <h2
          id={anchor}
          className="mb-4 scroll-mt-24 text-2xl font-bold text-foreground md:text-3xl"
        >
          {heading}
        </h2>
        <div className="max-w-3xl space-y-3 text-sm leading-relaxed text-muted-foreground md:text-base">
          <p>{guide.why}</p>
          <p>{guide.course}</p>
        </div>
      </div>

      <div>
        <h3 className={HEADING}>{guide.fields.title}</h3>
        <ul className="grid gap-3 sm:grid-cols-2">
          {guide.fields.items.map(({ icon, title, text }) => (
            <IconItem key={title} icon={icon} title={title}>
              <p>{text}</p>
            </IconItem>
          ))}
        </ul>
      </div>

      <div>
        <h3 className={HEADING}>作りたいもので選ぶ</h3>
        <div className="grid gap-4">
          <div className={CARD}>
            <h4 className="mb-1 text-sm font-bold text-muted-foreground">
              {guide.name}が合う
            </h4>
            <ul>
              {guide.fits.map((fit) => (
                <Fit key={fit.want} {...fit} />
              ))}
            </ul>
          </div>
          <div className={CARD}>
            <h4 className="mb-1 text-sm font-bold text-muted-foreground">
              ほかの技術が合う
            </h4>
            <ul>
              {guide.others.map((other) => (
                <Other key={other.want} {...other} />
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div>
        <h3 className={HEADING}>どれくらい使われているか</h3>
        <Demand guide={guide} />
      </div>
    </section>
  );
}
