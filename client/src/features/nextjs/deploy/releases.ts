/**
 * Gitのpushとマージ、環境変数の変更、再デプロイで、プレビューと本番の画面がどう変わるか。
 * 決まりはvercel.com/docsのGit・Environments・Environment variables・Instant Rollbackの説明に合わせてある。
 */

export type Target = "preview" | "production";

export interface Deployment {
  id: number;
  target: Target;
  branch: string;
  /** ビルドしたコードが出す見出し */
  heading: string;
  /** ビルドのときに書き込まれた、NEXT_PUBLIC_API_URLの値 */
  api: string;
  /** 作ったきっかけ */
  reason: string;
}

export interface ReleaseState {
  /** mainと、作業中のブランチのコード */
  main: string;
  branch: string;
  /** プロジェクトの設定にある、いまの環境変数 */
  env: Record<Target, string>;
  /** 古い順 */
  deployments: readonly Deployment[];
  /** 本番のURLが指しているデプロイ */
  live: number;
  /** 前のデプロイに戻している間は、新しい本番のデプロイを作っても、URLを自動で切り替えない */
  isPinned: boolean;
}

export type ReleaseAction =
  | { type: "push"; heading: string }
  | { type: "merge" }
  | { type: "env"; target: Target; value: string }
  | { type: "redeploy" }
  | { type: "rollback" }
  | { type: "promote" };

export const BRANCH = "feature/title";

export const HEADINGS = ["冬の写真展", "春の写真展", "夏の写真展"] as const;

export const API_VALUES: Record<Target, readonly string[]> = {
  preview: ["https://api-test.example.com", "https://api-test2.example.com"],
  production: ["https://api.example.com", "https://api-new.example.com"],
};

export const START: ReleaseState = {
  main: HEADINGS[0],
  branch: HEADINGS[0],
  env: { preview: API_VALUES.preview[0], production: API_VALUES.production[0] },
  deployments: [
    { id: 1, target: "production", branch: "main", heading: HEADINGS[0], api: API_VALUES.production[0], reason: "はじめの公開" },
  ],
  live: 1,
  isPinned: false,
};

function deploy(state: ReleaseState, target: Target, heading: string, reason: string): ReleaseState {
  const id = state.deployments.length + 1;
  const branch = target === "production" ? "main" : BRANCH;
  return {
    ...state,
    // 値は、作るときの設定から写す。あとで設定を変えても、できたデプロイは変わらない
    deployments: [...state.deployments, { id, target, branch, heading, api: state.env[target], reason }],
    live: target === "production" && !state.isPinned ? id : state.live,
  };
}

export const latestOf = ({ deployments }: ReleaseState, target: Target): Deployment | undefined =>
  deployments.findLast((item) => item.target === target);

export const liveOf = ({ deployments, live }: ReleaseState): Deployment =>
  deployments.find(({ id }) => id === live) ?? deployments[0];

/** ひとつ前の本番。無いか、もう戻しているならundefined */
export const previousOf = ({ deployments, live, isPinned }: ReleaseState): Deployment | undefined =>
  isPinned ? undefined : deployments.findLast(({ id, target }) => target === "production" && id < live);

export const canMerge = ({ main, branch }: ReleaseState): boolean => main !== branch;

export function release(state: ReleaseState, action: ReleaseAction): ReleaseState {
  switch (action.type) {
    case "push":
      return deploy({ ...state, branch: action.heading }, "preview", action.heading, `${BRANCH}へpush`);
    case "merge":
      return canMerge(state) ? deploy({ ...state, main: state.branch }, "production", state.branch, "mainへマージ") : state;
    case "env":
      return { ...state, env: { ...state.env, [action.target]: action.value } };
    case "redeploy":
      return state.isPinned ? state : deploy(state, "production", state.main, "本番を再デプロイ");
    case "rollback": {
      const previous = previousOf(state);
      return previous ? { ...state, live: previous.id, isPinned: true } : state;
    }
    case "promote":
      return state.isPinned ? { ...state, live: latestOf(state, "production")?.id ?? state.live, isPinned: false } : state;
  }
}

/** 起きたことの1文 */
export function describeRelease(before: ReleaseState, action: ReleaseAction): string {
  const after = release(before, action);
  switch (action.type) {
    case "push":
      return `プレビューに「${action.heading}」が出ました。本番は「${liveOf(after).heading}」のままです。`;
    case "merge":
      if (!canMerge(before)) return "ブランチとmainが同じなので、マージする変更がありません。";
      return before.isPinned
        ? "mainのコードで新しいデプロイを作りました。前のデプロイに戻している間は、本番のURLは自動では切り替わりません。"
        : `mainのコードで本番を作り直し、「${liveOf(after).heading}」に変わりました。APIの宛先は、本番の値です。`;
    case "env":
      return "設定の値だけが変わりました。もうできているデプロイは、作ったときの値のままです。";
    case "redeploy":
      return before.isPinned
        ? "前のデプロイに戻している間は、先に「最新を本番にする」を押します。"
        : "本番を作り直し、いまの設定の値を書き込みました。";
    case "rollback":
      return previousOf(before)
        ? `本番のURLが、前のデプロイ（${liveOf(after).id}番）を指しました。見出しも環境変数も、作ったときのままです。`
        : before.isPinned
          ? "もう、前のデプロイに戻しています。"
          : "これより前の本番はありません。";
    case "promote":
      return before.isPinned
        ? `本番のURLが、いちばん新しい本番のデプロイ（${liveOf(after).id}番）を指しました。このあとは、また自動で切り替わります。`
        : "本番は、もういちばん新しいデプロイです。";
  }
}

export interface ReleaseMission {
  id: string;
  text: string;
  note: string;
  done: (state: ReleaseState, last: ReleaseAction) => boolean;
}

export const RELEASE_MISSIONS: readonly ReleaseMission[] = [
  {
    id: "preview",
    text: "ブランチの見出しを変えてpushし、プレビューだけが変わることを見る",
    note: "本番を見ている人には影響がありません。APIの宛先も、プレビュー用の値です。",
    done: (state, { type }) => type === "push" && latestOf(state, "preview")?.heading !== liveOf(state).heading,
  },
  {
    id: "merge",
    text: "そのブランチをmainへマージして、本番を変える",
    note: "mainが変わると、本番のデプロイが新しく作られます。宛先は、本番用の値に変わりました。",
    done: (state, { type }) => type === "merge" && liveOf(state).heading !== HEADINGS[0],
  },
  {
    id: "env",
    text: "本番の`NEXT_PUBLIC_API_URL`を変え、本番の画面にも新しい宛先を出す",
    note: "設定を変えただけでは、画面は変わりません。そのあとに作ったデプロイから、新しい値が書き込まれます。",
    done: (state) => liveOf(state).api !== START.env.production,
  },
  {
    id: "rollback",
    text: "本番を、ひとつ前のデプロイに戻す",
    note: "ビルドし直さずに、できているデプロイへ切り替わります。このあとmainへマージしても、本番は自動では変わりません。",
    done: (state, { type }) => type === "rollback" && state.live < (latestOf(state, "production")?.id ?? 0),
  },
];
