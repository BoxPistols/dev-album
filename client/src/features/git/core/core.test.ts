import { describe, expect, it } from "vitest";
import { SOLUTIONS, type Move } from "../records/flows";
import { flowClock, replay, TARO } from "../engine/replay";
import { SCENARIOS, type ScenarioId } from "../scenarios";
import { complete } from "./complete";
import { graphOf } from "./graph";
import type { Scenario } from "./scenario";
import {
  edit,
  restart,
  startSession,
  submit,
  submitAll,
  type Session,
} from "./session";
import { viewOf } from "./view";

const play = (scenario: Scenario, moves: readonly Move[]) =>
  moves.reduce<Session>((session, move, i) => {
    const now = flowClock(scenario.setup.steps.length + i);
    if (typeof move === "string") return submit(session, scenario, move, now);
    const action = scenario.actions.find(({ id }) => id === move.press)!;
    return edit(session, scenario, action, now);
  }, startSession(scenario));

const at = (steps: Parameters<typeof replay>[0]["steps"]) =>
  replay({ config: TARO, steps }).world;
const repoAt = (steps: Parameters<typeof at>[0]) =>
  Object.values(at(steps).repos)[0];

describe("ページごとの練習", () => {
  const entries = Object.entries(SCENARIOS) as [ScenarioId, Scenario][];

  it.each(entries)("%s: 見本の進め方で、全部達成できる", (id, scenario) => {
    const { done } = play(scenario, SOLUTIONS[id]);
    expect([...done].sort()).toEqual(
      scenario.missions.map((mission) => mission.id).sort(),
    );
  });

  it.each(entries)("%s: 始まりの状態は、失敗なく作れる", (_, scenario) => {
    for (const result of replay(scenario.setup).results)
      expect(result.ok, result.output).toBe(true);
  });

  it.each(entries)(
    "%s: 状態を見るだけでは、変える操作のミッションを達成しない",
    (_, scenario) => {
      const { done } = play(scenario, ["git branch", "ls", "clear"]);
      expect(done).toEqual([]);
    },
  );

  it("ミッションは2〜4個で、idが重ならない", () => {
    for (const [id, { missions }] of entries) {
      expect(missions.length, id).toBeGreaterThanOrEqual(2);
      expect(missions.length, id).toBeLessThanOrEqual(4);
      expect(new Set(missions.map((m) => m.id)).size).toBe(missions.length);
    }
  });

  it.each(entries)(
    "%s: 練習のフォルダを消しても止まらず、最初からやり直せる",
    (id, scenario) => {
      const broken = play(scenario, [
        "cd ..",
        "rm -rf my-first-project my-react-app",
        "ls",
        "git status",
        "git log",
        ...scenario.commands,
      ]);
      const again = SOLUTIONS[id].reduce<Session>(
        (session, move, i) => {
          const now = flowClock(scenario.setup.steps.length + i);
          if (typeof move === "string")
            return submit(session, scenario, move, now);
          const action = scenario.actions.find((it) => it.id === move.press)!;
          return edit(session, scenario, action, now);
        },
        restart(broken, scenario),
      );
      expect(again.done).toHaveLength(scenario.missions.length);
    },
  );

  it("競合の印を残したままでは、直したことにならない", () => {
    const { done, world } = play(SCENARIOS.conflict, [
      "git merge feature/title",
      "git add hello.txt",
      "git commit",
    ]);
    expect(done).toEqual(["conflict"]);
    expect(Object.values(world.files).join()).toContain("<<<<<<<");
  });

  it("競合は、どちらを残しても直せる", () => {
    for (const { id } of SCENARIOS.conflict.actions) {
      const session = play(SCENARIOS.conflict, [
        "git merge feature/title",
        { press: id },
        "git add hello.txt",
        "git commit",
      ]);
      expect(session.done, id).toHaveLength(4);
    }
  });
});

describe("1回分の記録", () => {
  const { commit } = SCENARIOS;

  it("clearで出力を消しても、ファイルと打った行は残る", () => {
    const session = play(commit, [
      { press: "create-hello.txt" },
      "ls",
      "clear",
    ]);
    expect(session.entries).toEqual([]);
    expect(session.typed).toEqual(["ls", "clear"]);
    expect(viewOf(session.world).files.map(({ path }) => path)).toContain(
      "hello.txt",
    );
  });

  it("最初の状態に戻しても、達成の印は残る", () => {
    const session = restart(play(commit, SOLUTIONS.commit), commit);
    expect(session.world).toEqual(startSession(commit).world);
    expect(session.done).toHaveLength(commit.missions.length);
  });

  it("直前の操作で達成した数を数える。続けて貼り付けた行は、まとめて数える", () => {
    const first = play(commit, [{ press: "create-hello.txt" }]);
    const next = submitAll(
      first,
      commit,
      ["git add hello.txt", 'git commit -m "Add hello.txt file"'],
      flowClock(9),
    );
    expect(next.achieved).toBe(next.done.length - first.done.length);
    expect(next.achieved).toBeGreaterThan(1);
    expect(submit(next, commit, "ls", flowClock(10)).achieved).toBe(0);
  });

  it("いま押せないボタンは、理由を返して何も変えない", () => {
    const start = startSession(commit);
    const action = commit.actions.find(({ id }) => id === "append-hello.txt")!;
    const next = edit(start, commit, action, flowClock(9));
    expect(next.world).toBe(start.world);
    expect(next.note?.kind).toBe("help");
  });
});

describe("横に出す図", () => {
  const files = (session: Session) =>
    Object.fromEntries(
      viewOf(session.world).files.map(({ path, state }) => [path, state]),
    );

  it("ファイルの状態が、作業ツリー・ステージ・コミットの順に進む", () => {
    const steps: Move[] = [{ press: "create-hello.txt" }];
    expect(files(play(SCENARIOS.commit, steps))["hello.txt"]).toBe("untracked");
    steps.push("git add hello.txt");
    const staged = play(SCENARIOS.commit, steps);
    expect(files(staged)["hello.txt"]).toBe("staged");
    expect(viewOf(staged.world).staged).toEqual([
      { path: "hello.txt", kind: "new" },
    ]);
    expect(staged.changed).toEqual(["files", "staged"]);
    steps.push('git commit -m "Add hello.txt file"');
    const committed = play(SCENARIOS.commit, steps);
    expect(files(committed)["hello.txt"]).toBe("recorded");
    expect(viewOf(committed.world).staged).toEqual([]);
    expect(committed.changed).toContain("graph");
  });

  it("変わったファイルを上に、記録の対象外を最後に並べる", () => {
    const { world } = play(SCENARIOS["react-modify"], [
      { press: SCENARIOS["react-modify"].actions[0].id },
    ]);
    const shown = viewOf(world).files.map(({ state }) => state);
    expect(shown[0]).toBe("modified");
    expect(shown.at(-1)).toBe("ignored");
  });

  it("GitHubにだけあるコミットに、手元に無い印が付く", () => {
    const { world } = play(SCENARIOS["push-pull"], [
      "git push -u origin main",
      { press: "hanako" },
    ]);
    const main = viewOf(world).remote?.branches[0];
    expect(main?.commits.map(({ isLocal }) => isLocal)).toEqual([
      false,
      true,
      true,
    ]);
  });

  it("枝分かれとマージを、2つの列でつなぐ", () => {
    const { rows, lanes } = graphOf(
      repoAt([
        "git init site",
        "cd site",
        "echo 1 > a.txt",
        "git add .",
        "git commit -m base",
        "git switch -c topic",
        "echo 2 > b.txt",
        "git add .",
        "git commit -m topic",
        "git switch main",
        "echo 3 > c.txt",
        "git add .",
        "git commit -m main",
        "git merge topic -m merge",
      ]),
    );
    expect(lanes).toBe(2);
    expect(rows.map(({ subject, lane }) => [subject, lane])).toEqual([
      ["merge", 0],
      ["main", 0],
      ["topic", 1],
      ["base", 0],
    ]);
    // どの行も、下へ出した線が、次の行の上から入ってくる線とそろう
    rows.slice(1).forEach((row, i) => {
      const above = [...new Set([...rows[i].to, ...rows[i].passing])].sort();
      expect([...new Set([...row.from, ...row.passing])].sort()).toEqual(above);
    });
    expect(rows[0].refs).toEqual([{ name: "main", kind: "current" }]);
  });
});

describe("Tabの補完", () => {
  const world = at([
    "git init site",
    "cd site",
    "echo a > hello.txt",
    "git add .",
    "git commit -m a",
    "git branch feature/title",
  ]);

  it.each([
    ["git sta", "git sta"],
    ["git comm", "git commit "],
    ["git add he", "git add hello.txt "],
    ["git switch fea", "git switch feature/title "],
    ["git switch none", null],
    ["", null],
  ])("%s", (line, expected) => {
    expect(complete(world, line) ?? (expected === line ? line : null)).toBe(
      expected,
    );
  });
});
