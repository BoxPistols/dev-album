import type { Fault, Puzzle } from "../ModelQuiz";
import type { CheckRow } from "../models";
import recorded from "./recorded.json";

export type CraneName = keyof typeof recorded.models;

/** 模型の検査の結果。`pnpm check:blender --write`で取った記録を、そのまま使う */
export const checksOf = (model: CraneName): readonly CheckRow[] => recorded.models[model];

/** 「どこが悪いか」の選択肢 */
export const FAULTS: readonly Fault<CraneName>[] = [
  { model: "crane", label: "悪い所は無い" },
  { model: "pivot", label: "腕の原点が、根元にない" },
  { model: "orphan", label: "腕が、回る台の子になっていない" },
  { model: "visor", label: "運転室が、腕の通り道にある" },
  { model: "rope", label: "ロープの原点が、上の端にない" },
  { model: "stretch", label: "フックが、ロープの子になっている" },
];

/** 見分ける順に並べた模型 */
export const PUZZLES: readonly Puzzle<CraneName>[] = [
  { model: "pivot", explain: "原点が腕の真ん中にあります。腕を上げると真ん中を軸に回り、根元が台から外れて下がります。" },
  { model: "orphan", explain: "腕の親が、回る台ではなく、いちばん上のCraneです。旋回すると台だけが回り、腕は元の向きに残ります。" },
  { model: "crane", explain: "どこまで動かしても、つながったままです。検査のどの項目にも合格しています。" },
  { model: "visor", explain: "運転室のひさしが、腕の真上まで伸びています。水平のときは触れませんが、腕を上げると突き抜けます。" },
  { model: "rope", explain: "原点がロープの真ん中にあります。長さを変えると上下の両方へ伸び縮みし、腕の先からもフックからもずれます。" },
  { model: "stretch", explain: "フックの親が、腕の先ではなくロープです。ロープの長さは拡大率で変えるので、フックも一緒に伸び、位置も二重に動きます。" },
];
