/** 3つのCLIの受け渡し。場面ごとの手順と、困りごとが起きたときの変え方 */
export type Who = "claude" | "codex" | "agy" | "human";
export type SceneId = "plan" | "build" | "review" | "stuck";
export type TroubleId = "none" | "limit" | "login" | "timeout" | "split";

export const WHO_LABEL: Record<Who, string> = {
  claude: "Claude Code",
  codex: "Codex",
  agy: "agy",
  human: "人",
};

export interface Step {
  by: Who;
  /** 何をするか */
  does: string;
  /** 打つコマンド。Claude Codeの行では、対話で頼む文 */
  run?: string;
  /** 次へ渡す物 */
  gives?: string;
}

export interface ShownStep extends Step {
  /** skip: この回はやらない、changed: やり方を変えた */
  state: "same" | "skip" | "changed";
}

export const SCENES: readonly { value: SceneId; label: string }[] = [
  { value: "plan", label: "設計を比べる" },
  { value: "build", label: "実装を分ける" },
  { value: "review", label: "差分を見てもらう" },
  { value: "stuck", label: "直らない不具合" },
];

export const TROUBLES: readonly { value: TroubleId; label: string }[] = [
  { value: "none", label: "順調" },
  { value: "limit", label: "Codexの利用枠が切れた" },
  { value: "login", label: "agyのログインが切れた" },
  { value: "timeout", label: "agyが時間切れになった" },
  { value: "split", label: "2つの答えが食い違う" },
];

/**
 * agyに頼む1回分。作業ツリーを作れなければ頼まず、最後に必ず消す。
 * 前の回の物が残っていると、古いコードを読ませてしまうため
 */
const askAgy = (ask: string, out: string, before = "") =>
  `git worktree add --detach ../app-agy HEAD &&${before}
(cd ../app-agy && agy -p "${ask}" --sandbox) > ${out}
git worktree remove --force ../app-agy`;

export const STEPS: Record<SceneId, readonly Step[]> = {
  plan: [
    {
      by: "claude",
      does: "関係するファイルを読み、依頼書を書いてコミットする",
      run: "> 検索機能の依頼書をhandoff/task.mdに書いて。書けたらコミットして。実装はまだしない",
      gives: "handoff/task.md",
    },
    {
      by: "codex",
      does: "依頼書だけを読んで、設計案を1つ出す",
      run: 'codex exec --sandbox read-only "$(cat handoff/task.md)" > handoff/plan-codex.md',
      gives: "handoff/plan-codex.md",
    },
    {
      by: "agy",
      does: "使い捨ての作業ツリーで、別の設計案を出す",
      run: askAgy("$(cat handoff/task.md)", "handoff/plan-agy.md"),
      gives: "handoff/plan-agy.md",
    },
    {
      by: "claude",
      does: "2つの案を、変更する量・戻しやすさ・確かめ方で比べた表にする",
      run: "> handoff/の2つの案を比べて表にして。決めるのは私がやる",
      gives: "比べた表",
    },
    { by: "human", does: "案を1つ選び、選んだ理由を依頼書に書き足す" },
  ],
  build: [
    {
      by: "claude",
      does: "同じファイルを触らないように作業を2つに分け、依頼書を書いてコミットする",
      run: "> APIと画面に分けて、handoff/api.mdに依頼書を書いて。触ってよいフォルダも決めて、コミットして",
      gives: "handoff/api.md",
    },
    {
      by: "codex",
      does: "別の作業ツリーで、APIの側だけを実装する",
      run: 'git worktree add -b feature-api ../app-codex\ncodex exec --sandbox workspace-write -C ../app-codex "$(cat handoff/api.md)"',
      gives: "../app-codexに残る、コミット前の変更",
    },
    {
      by: "claude",
      does: "元の場所で、画面の側を実装する",
      run: "> 画面の側を実装して。APIのフォルダには触らない",
      gives: "手元のブランチ",
    },
    {
      by: "human",
      does: "src/apiの外が変わっていないかを確かめ、差分を読む",
      run: "git -C ../app-codex status --short\ngit -C ../app-codex add src/api\ngit -C ../app-codex diff --cached",
    },
    // 差分を読む前に取り込まれないよう、コピーする単位を分けておく
    {
      by: "human",
      does: "問題が無ければコミットして、手元へ取り込む",
      run: 'git -C ../app-codex commit -m "検索のAPIを足す"\ngit merge feature-api',
    },
    {
      by: "claude",
      does: "取り込んだ状態で、全体のテストを通す",
      run: "> 全体のテストを実行して、落ちた物を直して",
    },
  ],
  review: [
    {
      by: "claude",
      does: "実装とテストを終えて、コミットする",
      gives: "mainとの差分",
    },
    {
      by: "codex",
      does: "読み取り専用で、差分を読む",
      run: "mkdir -p handoff\ncodex exec review --base main > handoff/review-codex.md",
      gives: "handoff/review-codex.md",
    },
    {
      by: "agy",
      does: "使い捨ての作業ツリーで、ファイルにした差分を読む",
      run: `mkdir -p handoff\n${askAgy(
        "review.diffを読み、不具合だけを挙げて",
        "handoff/review-agy.md",
        "\ngit diff main...HEAD > ../app-agy/review.diff &&",
      )}`,
      gives: "handoff/review-agy.md",
    },
    {
      by: "claude",
      does: "指摘を1件ずつ、再現するかコードを読んで確かめる",
      run: "> handoff/の指摘を1件ずつ確かめて、直す・直さない・人が決めるに分けて。まだ直さない",
      gives: "判断の表",
    },
    { by: "human", does: "表を見て、直す物を決める" },
    {
      by: "claude",
      does: "失敗するテストを書いてから、決めた物だけを直す",
    },
  ],
  stuck: [
    {
      by: "claude",
      does: "分かっている事実と、試して外れたことを書き出してコミットする",
      run: "> ここまでの調査をhandoff/bug.mdに書いて。再現手順・ログ・試したことだけ。原因の予想は書かず、コミットして",
      gives: "handoff/bug.md",
    },
    {
      by: "codex",
      does: "事実だけを読み、原因の候補を出す",
      run: 'codex exec --sandbox read-only "$(cat handoff/bug.md)" > handoff/cause-codex.md',
      gives: "handoff/cause-codex.md",
    },
    {
      by: "agy",
      does: "同じ事実から、別に原因の候補を出す",
      run: askAgy("$(cat handoff/bug.md)", "handoff/cause-agy.md"),
      gives: "handoff/cause-agy.md",
    },
    {
      by: "claude",
      does: "候補ごとに、当たっているかを見分ける実験をする",
      run: "> 候補ごとに、当たりなら結果が変わる実験を1つ考えて、順に試して",
      gives: "実験の結果",
    },
    { by: "human", does: "原因が確かめられた物だけ、直してよいと伝える" },
  ],
};

export const TROUBLE_NOTE: Record<TroubleId, string> = {
  none: "依頼も答えもファイルに残るので、途中で止めても続きから始められます。",
  limit:
    "残った1つで進めます。読んだのが片方だけだったことを、判断の表かPRに書いておきます。枠が戻るまで待つか、費用を払って続けるかは人が決めます。",
  login:
    "ログインはブラウザで人が行う操作です。agy login --statusの終了コードが1なら、agy loginをしてからその手順だけをやり直します。",
  timeout:
    "途中までの答えは使いません。終了コード3は時間切れやエラーの印です。依頼を小さくして、同じ手順だけをやり直します。",
  split:
    "多数決にも、Claude Codeの好みにもしません。どちらかが正しければ結果が変わる実験をして決め、実験で決まらない物は人が選びます。",
};

const skip = (step: Step, does: string): ShownStep => ({
  by: step.by,
  does,
  state: "skip",
});

/** 選んだ場面の手順に、困りごとを当てはめる */
export function stepsFor(scene: SceneId, trouble: TroubleId): ShownStep[] {
  const steps = STEPS[scene];
  const readers = steps.filter(({ by }) => by === "codex" || by === "agy");
  const lastReader = readers.at(-1);
  return steps.map((step): ShownStep => {
    if (trouble === "limit" && step.by === "codex") {
      return scene === "build"
        ? {
            ...step,
            by: "claude",
            does: "Codexの代わりに、サブエージェントが別の作業ツリーでAPIの側を実装する",
            run: "> handoff/api.mdの作業を、作業ツリーを分けたサブエージェントに任せて",
            gives: "サブエージェントの作業ツリーに残る変更",
            state: "changed",
          }
        : skip(step, "この回は休む。「Codexは読んでいない」と記録する");
    }
    if (trouble === "limit" && step.run?.includes("-C ../app-codex")) {
      return {
        by: step.by,
        does: step.run.includes("commit")
          ? "問題が無ければ、サブエージェントの変更を手元へ取り込むよう伝える"
          : "サブエージェントの差分を読む",
        state: "changed",
      };
    }
    if (trouble === "login" && step.by === "agy") {
      return {
        ...step,
        does: `ログインし直してから、${step.does}`,
        run: `agy login --status || agy login\n${step.run}`,
        state: "changed",
      };
    }
    if (trouble === "timeout" && step.by === "agy") {
      return {
        ...step,
        does: "途中の答えは捨てる。読む範囲を1つのフォルダに絞り、時間の上限を付けてやり直す",
        run: step.run?.replace("--sandbox", "--sandbox --print-timeout 10m"),
        state: "changed",
      };
    }
    // 食い違いは、2つが答えた次の手順で裁く
    const next = lastReader && steps[steps.indexOf(lastReader) + 1];
    if (trouble === "split" && readers.length > 1 && step === next) {
      return {
        ...step,
        does: "食い違う所だけを抜き出し、どちらが正しいかで結果が変わる実験をする",
        run: "> 2つの答えが食い違う所を挙げて。それぞれ、結果で白黒が付く実験を1つ実行して",
        gives: "実験の結果と、決まらなかった物の一覧",
        state: "changed",
      };
    }
    return { ...step, state: "same" };
  });
}

/** その困りごとが、この場面で起きうるか。1つしか頼まない場面では食い違わない */
export const canHappen = (scene: SceneId, trouble: TroubleId) =>
  trouble === "none" ||
  stepsFor(scene, trouble).some(({ state }) => state !== "same");
