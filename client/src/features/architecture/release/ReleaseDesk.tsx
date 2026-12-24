import { useState } from "react";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import { CHOICE_ROW } from "@/features/course/ui/buttons";
import Missions from "@/features/nextjs/ui/Missions";
import { useAchieved } from "@/features/nextjs/ui/useAchieved";
import { bumpOf, changelogOf, changesWith, commitOf, CURRENT, largestBump, metMissions, MISSIONS, nextVersion, type Bump } from "./model";

const BUMPS: Record<Bump, string> = {
  major: "MAJOR",
  minor: "MINOR",
  patch: "PATCH",
  none: "番号は変えない",
};

const REASONS: Record<Bump, string> = {
  major: "使う側のコードの書き直しが要るので、左の桁を上げます",
  minor: "使える物が増えます。いまのコードはそのまま動くので、真ん中の桁を上げます",
  patch: "使い方は変わらず、直っただけなので、右の桁を上げます",
  none: "使う側に届く変更が無いので、新しいバージョンを出しません",
};

/** 出す変更を選ぶと、次のバージョン番号と変更履歴が決まる */
export default function ReleaseDesk() {
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [keepsOldName, setKeepsOldName] = useState(false);
  const changes = changesWith(keepsOldName);
  const chosen = changes.filter(({ id }) => picked.has(id));
  const bump = largestBump(chosen);
  const changelog = changelogOf(chosen);
  const achieved = useAchieved(metMissions(chosen, keepsOldName));

  const toggle = (id: string) => {
    const next = new Set(picked);
    if (!next.delete(id)) next.add(id);
    setPicked(next);
  };

  return (
    <LabFrame
      title="変更を選んで、次のバージョン番号を決める"
      hint={`社内のデザインシステムは、いま${CURRENT}です。今回出す変更を選ぶと、次の番号と変更履歴が決まります。`}
    >
      <Missions missions={MISSIONS} achieved={achieved} />
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-bold text-foreground">今回出す変更</legend>
            {changes.map((change) => (
              <label key={change.id} className={CHOICE_ROW}>
                <input type="checkbox" checked={picked.has(change.id)} onChange={() => toggle(change.id)} className="h-4 w-4 shrink-0 accent-primary" />
                <span className="min-w-0 flex-1 break-words font-mono text-xs leading-relaxed">{commitOf(change)}</span>
                {/* 選ぶ前に自分で考えられるように、選んだあとで見せる。場所は先に取っておく */}
                <span aria-hidden={!picked.has(change.id)} className={`shrink-0 text-xs font-bold ${picked.has(change.id) ? "" : "invisible"}`}>
                  {BUMPS[bumpOf(change)]}
                </span>
              </label>
            ))}
          </fieldset>
          <Choices
            label="Buttonのvariantの名前の変え方"
            showLabel
            items={[
              { label: "一度に置き換える", value: false },
              { label: "古い名前も残す", value: true },
            ]}
            value={keepsOldName}
            onPick={setKeepsOldName}
          />
        </div>
        <div className="min-w-0 space-y-3">
          <div role="status" className="min-h-36 rounded-xl border border-border bg-card p-3">
            <p className="text-xs text-muted-foreground">次のバージョン</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground">
              {CURRENT} → {nextVersion(CURRENT, bump)}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-foreground">
              {chosen.length === 0 ? "出す変更を選ぶと、番号が決まります" : `${BUMPS[bump]}: ${REASONS[bump]}`}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="text-xs text-muted-foreground">CHANGELOG.mdに足す内容</p>
            <pre className="mt-2 min-h-64 whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-foreground">
              {changelog || "（まだありません）"}
            </pre>
          </div>
        </div>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        番号の決め方はSemantic Versioningにならっています。この決まりが当てはまるのは、番号が1.0.0になってからです。0.x.yの間は、いつ何が変わってもよい時期として扱われます。
      </p>
    </LabFrame>
  );
}
