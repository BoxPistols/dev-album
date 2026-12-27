import type { Fault, Puzzle } from "./ModelQuiz";
import recorded from "./recorded.json";

export type ModelName = keyof typeof recorded.models;

export interface CheckRow {
  name: string;
  ok: boolean;
  found: string;
}

/** 模型の検査の結果。`pnpm check:blender --write`で取った記録を、そのまま使う */
export const checksOf = (model: ModelName): readonly CheckRow[] => recorded.models[model];

export const BPY_VERSION = recorded.bpy;

/** 「どこが悪いか」の選択肢 */
export const FAULTS: readonly Fault<ModelName>[] = [
  { model: "lighthouse", label: "悪い所は無い" },
  { model: "flipped", label: "面が裏返っている" },
  { model: "hole", label: "面が抜けて、穴があいている" },
  { model: "scale", label: "拡大率が適用されていない" },
  { model: "origin", label: "原点の高さがずれている" },
  { model: "heavy", label: "三角形が多すぎる" },
];

/** 見分ける順に並べた模型 */
export const PUZZLES: readonly Puzzle<ModelName>[] = [
  { model: "hole", explain: "塔の右手前の面が1枚抜けています。見る角度によっては気づけません。検査は、2枚の面にはさまれていない辺を数えて見つけます。" },
  { model: "lighthouse", explain: "この模型は、どの項目にも合格しています。" },
  { model: "scale", explain: "塔だけ、半分の大きさで作って2倍に拡大したままです。見た目は変わりませんが、塔の子にした1mの箱も2倍になります。" },
  { model: "flipped", explain: "塔の面がすべて内を向いています。片面だけを描くと手前の壁が消え、両面を描くとほとんど気づけません。" },
  { model: "heavy", explain: "塔の面を細かく分けすぎています。形は同じなので、面の網を出すか、数を数えないと分かりません。" },
  { model: "origin", explain: "原点が塔の中ほどにあります。高さ0に置くと、下の半分が地面に沈みます。" },
];

/** 不合格になった項目の名前。無ければ空 */
export const failedIn = (rows: readonly CheckRow[]) => rows.filter((row) => !row.ok).map((row) => row.name).join("・");
