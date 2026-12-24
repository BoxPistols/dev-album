import { describe, expect, it } from "vitest";
import { hunksOf } from "./diff";
import { ignored } from "./ignore";
import { mergeText } from "./merge";
import { blobHash, formatDate, treeHash } from "./objects";
import { emptyWorld, flowClock, replay, TARO } from "./replay";
import { sha1 } from "./sha1";
import { run } from "./shell";
import { likelyCommand, similarCommands } from "./suggest";
import type { World } from "./types";
import { readLine } from "./words";

const bytes = (text: string) => new TextEncoder().encode(text);
const now = flowClock(0);
const after = (...steps: string[]): World =>
  replay({ config: TARO, steps }).world;

describe("Gitの番号", () => {
  it("SHA-1の決まった例と同じ値になる", () => {
    expect(sha1(bytes("abc"))).toBe("a9993e364706816aba3e25717850c26c9cd0d89d");
    expect(sha1(bytes("a".repeat(200)))).toBe(
      "e61cfffe0d9195a525fc6cf06ca2d77119c24a40",
    );
  });

  it("ファイルとフォルダの番号が、本物のgitと同じになる", () => {
    // echo hello | git hash-object --stdin
    expect(blobHash("hello\n")).toBe(
      "ce013625030ba8dba906f756967f9e9ca394464a",
    );
    // git hash-object -t tree /dev/null
    expect(treeHash({})).toBe("4b825dc642cb6eb9a060e54bf8d69288fbee4904");
  });

  it("日時を、gitの形で書く", () => {
    expect(formatDate({ seconds: 1775437200, offset: 540 })).toBe(
      "Mon Apr 6 10:00:00 2026 +0900",
    );
    expect(formatDate({ seconds: 0, offset: -210 })).toBe(
      "Wed Dec 31 20:30:00 1969 -0330",
    );
  });
});

describe("差分とマージ", () => {
  it("増えた行と消えた行を、前後3行と一緒に出す", () => {
    const before = "1\n2\n3\n4\n5\n6\n7\n8\n";
    expect(hunksOf(before, before.replace("5\n", "five\n"))).toEqual([
      "@@ -2,7 +2,7 @@",
      " 2",
      " 3",
      " 4",
      "-5",
      "+five",
      " 6",
      " 7",
      " 8",
    ]);
  });

  it("最後に改行が無いことを示す", () => {
    expect(hunksOf("a\n", "a")).toEqual([
      "@@ -1 +1 @@",
      "-a",
      "+a",
      "\\ No newline at end of file",
    ]);
  });

  const merge = (base: string, ours: string, theirs: string) =>
    mergeText(base, ours, theirs, { ours: "HEAD", theirs: "topic" });

  it("離れた行の変更は、両方を残す", () => {
    const base = "1\n2\n3\n4\n5\n";
    expect(
      merge(base, base.replace("1", "one"), base.replace("5", "five")),
    ).toEqual({ content: "one\n2\n3\n4\nfive\n", clean: true });
  });

  it("同じ行の変更は、印を付けて両方を並べる", () => {
    expect(merge("a\n", "b\n", "c\n")).toEqual({
      content: "<<<<<<< HEAD\nb\n=======\nc\n>>>>>>> topic\n",
      clean: false,
    });
  });
});

describe("打った行の読み取り", () => {
  const words = (line: string) => {
    const read = readLine(line);
    return "steps" in read
      ? read.steps.map((step) => step.words.map(({ text }) => text))
      : read.problem;
  };

  it("引用符の中は、空白も1つの言葉にする", () => {
    expect(words(`git commit -m "Add hello.txt file"`)).toEqual([
      ["git", "commit", "-m", "Add hello.txt file"],
    ]);
  });

  it("スマホが入れる曲がった引用符も読める", () => {
    expect(words("git commit -m “Add a”")).toEqual([
      ["git", "commit", "-m", "Add a"],
    ]);
  });

  it("&&とコメントを分ける", () => {
    expect(words("cd a && ls # 中身を見る")).toEqual([["cd", "a"], ["ls"]]);
  });

  it("閉じていない引用符を見つける", () => {
    expect(words(`git commit -m "Add`)).toBe("quote");
  });
});

describe("打ち間違いの助け", () => {
  it.each([
    ["stauts", "status"],
    ["comit", "commit"],
    ["psuh", "push"],
    ["brnch", "branch"],
    ["swich", "switch"],
  ])("「git %s」には「git %s」を挙げる", (typed, name) => {
    expect(similarCommands(typed)).toContain(name);
    expect(likelyCommand(typed)).toBe(name);
  });

  it("英語の出力に、日本語の一言を添える", () => {
    const result = run(after("git init site", "cd site"), "git stauts", now);
    expect(result).toMatchObject({ ok: false, note: { kind: "help" } });
    expect(result.output).toContain("git: 'stauts' is not a git command.");
    expect(result.note?.text).toContain("git status");
  });

  it("この端末に無いコマンドは、そのことを伝える", () => {
    const { note } = run(emptyWorld(), "git rebase main", now);
    expect(note).toMatchObject({ kind: "limit" });
  });
});

describe("途中で止まらない", () => {
  // どのオブジェクトにも最初からある名前。名前から引く一覧で、取り違えやすい
  it.each([
    "git constructor",
    "toString",
    "git switch constructor",
    "git show HEAD:toString",
    "touch __proto__",
    "echo a > constructor",
    "git push origin constructor",
  ])("「%s」は、使えない名前だと伝える", (line) => {
    const world = after(
      "git init site",
      "cd site",
      "git commit --allow-empty -m a",
    );
    const result = run(world, line, now);
    expect(result).toMatchObject({ ok: false, note: { kind: "limit" } });
    expect(result.world).toBe(world);
  });

  it("メッセージとechoで書く文には、どの言葉も使える", () => {
    const world = after("git init site", "cd site", "echo constructor > a.txt");
    const { ok, output } = run(
      world,
      "git add . && git commit -m constructor",
      now,
    );
    expect(ok, output).toBe(true);
    expect(output).toContain("constructor");
  });
});

describe("この端末で止めている操作", () => {
  it.each([
    ["git commit README.md -m x", "git add README.md"],
    ["git branch -M main", "main"],
    ["git log main...topic", "この端末では"],
    ["git show HEAD:docs", "この端末では"],
  ])("「%s」は、状態を変えずに、別の進め方を伝える", (line, hint) => {
    const world = after(
      "git init site",
      "cd site",
      "mkdir docs",
      "echo a > README.md",
      "echo a > docs/a.md",
      "git add .",
      "git commit -m a",
      "git switch -c topic",
      "echo b > README.md",
    );
    const result = run(world, line, now);
    expect(result).toMatchObject({ ok: false, note: { kind: "limit" } });
    expect(result.note?.text).toContain(hint);
    expect(result.world).toBe(world);
  });
});

describe(".gitignore", () => {
  it.each([
    ["node_modules", "node_modules/react/index.js", true],
    ["dist/", "dist/index.js", true],
    ["*.log", "logs/today.log", true],
    ["/dist", "src/dist/a.js", false],
    ["# node_modules", "node_modules/a.js", false],
  ])("「%s」が「%s」を対象外にする: %s", (rule, path, expected) => {
    expect(ignored(rule)(path)).toBe(expected);
  });
});

describe("ファイルを変えるコマンド", () => {
  it("失敗した行のあとは、&&の続きを動かさない", () => {
    const world = run(emptyWorld(), "cd none && mkdir made", now).world;
    expect(world.dirs).toEqual(emptyWorld().dirs);
  });

  it("元の状態を書き換えない", () => {
    const before = after("git init site", "cd site", "echo a > a.txt");
    const copy = structuredClone(before);
    run(before, "git add a.txt && git commit -m a", now);
    expect(before).toEqual(copy);
  });
});
