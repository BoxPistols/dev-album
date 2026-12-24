/** 変更の種類から、次のバージョン番号と変更履歴を決める（Semantic VersioningとConventional Commits） */

export type Bump = "major" | "minor" | "patch" | "none";

export interface Change {
  id: string;
  /** コミットの種類。!は、使う側のコードが動かなくなる変更 */
  type: "feat" | "fix" | "docs" | "refactor";
  scope: string;
  text: string;
  isBreaking?: boolean;
}

export const CURRENT = "1.4.2";

export const CHANGES: readonly Change[] = [
  { id: "hover", type: "fix", scope: "Button", text: "押せないときに、ホバーの色が付かないようにする" },
  { id: "outline", type: "fix", scope: "Input", text: "フォーカスの枠の色を直す" },
  { id: "tooltip", type: "feat", scope: "Tooltip", text: "Tooltipを追加する" },
  { id: "variant", type: "feat", scope: "Button", text: 'variantの"primary"を"filled"に変える', isBreaking: true },
  { id: "docs", type: "docs", scope: "Input", text: "使い方の例を足す" },
];

/** 名前の変更を、古い名前も残す形に置き換えた物 */
export const SOFT_RENAME: Change = {
  id: "variant",
  type: "feat",
  scope: "Button",
  text: 'variantに"filled"を足し、"primary"を非推奨にする',
};

export const changesWith = (keepsOldName: boolean): Change[] =>
  CHANGES.map((change) => (keepsOldName && change.id === SOFT_RENAME.id ? SOFT_RENAME : change));

export const commitOf = ({ type, scope, text, isBreaking }: Change): string => `${type}(${scope})${isBreaking ? "!" : ""}: ${text}`;

export function bumpOf({ type, isBreaking }: Change): Bump {
  if (isBreaking) return "major";
  return type === "feat" ? "minor" : type === "fix" ? "patch" : "none";
}

const ORDER: readonly Bump[] = ["none", "patch", "minor", "major"];

/** いちばん大きい変更に合わせる */
export const largestBump = (changes: readonly Change[]): Bump =>
  changes.map(bumpOf).reduce((a, b) => (ORDER.indexOf(b) > ORDER.indexOf(a) ? b : a), "none");

/** 上げた桁より下は、0に戻す */
export function nextVersion(version: string, bump: Bump): string {
  const [major, minor, patch] = version.split(".").map(Number);
  if (bump === "major") return `${major + 1}.0.0`;
  if (bump === "minor") return `${major}.${minor + 1}.0`;
  return bump === "patch" ? `${major}.${minor}.${patch + 1}` : version;
}

const SECTIONS: readonly { title: string; has: (change: Change) => boolean }[] = [
  { title: "BREAKING CHANGES", has: ({ isBreaking }) => isBreaking === true },
  { title: "追加", has: (change) => bumpOf(change) === "minor" },
  { title: "修正", has: (change) => bumpOf(change) === "patch" },
];

export function changelogOf(changes: readonly Change[]): string {
  const bump = largestBump(changes);
  if (bump === "none") return "";
  const parts = SECTIONS.flatMap(({ title, has }) => {
    const found = changes.filter(has);
    return found.length > 0 ? [`### ${title}\n${found.map(({ scope, text }) => `- **${scope}**: ${text}`).join("\n")}`] : [];
  });
  return [`## [${nextVersion(CURRENT, bump)}]`, ...parts].join("\n\n");
}

export type MissionId = "patch" | "minor" | "major" | "soft";

export const MISSIONS: readonly { id: MissionId; text: string; note?: string }[] = [
  { id: "patch", text: "修正だけを選んで、次のバージョンを`1.4.3`にする" },
  {
    id: "minor",
    text: "修正と、新しい部品の追加をいっしょに選ぶ。`1.5.0`になる",
    note: "いちばん大きい変更に合わせます。真ん中の桁を上げたら、右の桁は0に戻します。",
  },
  { id: "major", text: "使う側のコードが動かなくなる変更を1つ入れて、`2.0.0`にする" },
  {
    id: "soft",
    text: "「古い名前も残す」に変える。名前の変更を入れたまま、`1.5.0`で出せる",
    note: "非推奨にするだけなら、使う側はそのまま動きます。移る時間を取ってから、次のMAJORで消します。",
  },
];

export function metMissions(changes: readonly Change[], keepsOldName: boolean): MissionId[] {
  const has = (type: Change["type"]) => changes.some((change) => change.type === type);
  const bump = largestBump(changes);
  const met: MissionId[] = [];
  if (bump === "patch") met.push("patch");
  if (bump === "minor" && has("fix")) met.push("minor");
  if (bump === "major") met.push("major");
  if (bump === "minor" && keepsOldName && changes.some(({ id }) => id === SOFT_RENAME.id)) met.push("soft");
  return met;
}
