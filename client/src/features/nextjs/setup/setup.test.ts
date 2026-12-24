import { describe, expect, it } from "vitest";
import { SETUP_MISSIONS } from "./missions";
import { isPicture, roleOf } from "./roles";
import recorded from "./scaffold.json";
import { changeBetween, commandFor, DEFAULTS, describeChange, filesFor, QUESTIONS, stillOpen, type Answers, type Scaffold } from "./scaffold";

const scaffold: Scaffold = recorded;
const answers = (patch: Partial<Answers> = {}): Answers => ({ ...DEFAULTS, ...patch });
const files = (patch: Partial<Answers> = {}) => filesFor(answers(patch), scaffold);

describe("create-next-appの答えとファイル", () => {
  it("既定の答えで、記録したファイルができる", () => {
    const paths = Object.keys(files());
    expect(paths).toContain("app/layout.tsx");
    expect(paths).toContain("AGENTS.md");
    expect(paths).not.toContain("postcss.config.mjs");
    expect(paths).not.toContain("app/page.module.css");
    expect(files()["next.config.ts"]).toContain("cacheComponents: true");
    expect(files({ cache: "no" })["next.config.ts"]).not.toContain("cacheComponents");
  });

  it("どの答えの組み合わせでも、画面と設定のファイルがそろい、役割の説明がある", () => {
    const all = QUESTIONS.reduce<Answers[]>(
      (rows, { id, options }) => rows.flatMap((row) => options.map(({ value }) => ({ ...row, [id]: value }))),
      [DEFAULTS],
    );
    expect(all).toHaveLength(192);
    for (const each of all) {
      const made = filesFor(each, scaffold);
      const extension = each.typescript === "yes" ? "tsx" : "js";
      const root = each.src === "yes" ? "src/app" : "app";
      expect(made).toHaveProperty([`${root}/page.${extension}`]);
      expect(made).toHaveProperty([`${root}/layout.${extension}`]);
      expect(made).toHaveProperty(["package.json"]);
      for (const [path, code] of Object.entries(made)) {
        expect(roleOf(path), path).not.toBe("");
        expect(code === "", path).toBe(isPicture(path));
      }
    }
  });

  it("名前の似たファイルにも、それぞれの役割が出る", () => {
    expect(roleOf("src/app/page.js")).toContain("画面です");
    expect(roleOf("src/app/page.module.css")).toContain("CSS");
    expect(roleOf("jsconfig.json")).toContain("JavaScript");
  });

  it("答えを、1行のコマンドの指定にする", () => {
    expect(commandFor(DEFAULTS)).toBe(
      "npx create-next-app@latest my-app --ts --eslint --no-react-compiler --tailwind --no-src-dir --cache-components --agents-md",
    );
    expect(commandFor(answers({ typescript: "no", linter: "biome" }))).toContain("--js --biome");
  });

  it("答えを変えて起きたことを、1文で伝える", () => {
    expect(describeChange(changeBetween(files(), files({ agents: "no" })))).toBe("AGENTS.mdがなくなりました。");
    expect(describeChange(changeBetween(files(), files({ cache: "no" })))).toBe("next.config.tsの中身が変わりました。");
    expect(describeChange(changeBetween(files(), files()))).toBe("できるファイルは変わりません。");
    expect(describeChange(changeBetween(files(), files({ tailwind: "no" })))).toContain("app/page.module.cssが増えました");
  });

  it("開いていたファイルが移ったら、同じ役割のファイルを開いたままにする", () => {
    expect(stillOpen("app/layout.tsx", files({ src: "yes" }))).toBe("src/app/layout.tsx");
    expect(stillOpen("app/layout.tsx", files({ typescript: "no" }))).toBe("app/layout.js");
    expect(stillOpen("next.config.ts", files({ typescript: "no" }))).toBe("next.config.mjs");
    expect(stillOpen("tsconfig.json", files({ typescript: "no" }))).toBe("app/page.js");
    expect(stillOpen("AGENTS.md", files())).toBe("AGENTS.md");
  });
});

describe("ミッション", () => {
  const doneAt = (patch: Partial<Answers>, open: string) =>
    SETUP_MISSIONS.filter(({ done }) => done({ answers: answers(patch), open })).map(({ id }) => id);

  it("はじめの様子では、どれも達成していない", () => {
    expect(doneAt({}, "app/page.tsx")).toEqual([]);
  });

  it("src/の中に入れるミッションは、別のファイルを開いたままでも達成する", () => {
    expect(doneAt({ src: "yes" }, "next.config.ts")).toEqual(["src"]);
  });

  it("書いてあるとおりに操作すると達成し、開くファイルは本当にできる", () => {
    const steps: [string, Partial<Answers>, string][] = [
      ["layout", {}, "app/layout.tsx"],
      ["src", { src: "yes" }, "src/app/page.tsx"],
      ["css", { tailwind: "no" }, "app/page.module.css"],
      ["js", { typescript: "no" }, "jsconfig.json"],
    ];
    expect(steps.map(([id]) => id)).toEqual(SETUP_MISSIONS.map(({ id }) => id));
    for (const [id, patch, open] of steps) {
      expect(files(patch)).toHaveProperty([open]);
      expect(doneAt(patch, open)).toEqual([id]);
    }
  });
});
