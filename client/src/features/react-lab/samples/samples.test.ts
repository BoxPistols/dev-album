import { afterEach, describe, expect, it } from "vitest";
import { filesWithBlank } from "@/features/nextjs/core/compile";
import { openLab, type TestLab } from "../testing/harness";
import type { ReactSample } from "../types";
import { API_POST } from "./api";
import { BUTTON_API } from "./design-system";
import { SAMPLES } from "./index";
import { PORTFOLIO_CONTACT } from "./portfolio";

let lab: TestLab | undefined;
afterEach(() => lab?.session.close());

describe.each(SAMPLES.map((sample) => [sample.id, sample] as const))("%s", (_, sample) => {
  it("はじめは未達成で、書いてある操作をすると、すべて達成できる", async () => {
    expect(sample.missions.length).toBeGreaterThanOrEqual(2);
    expect(sample.missions.length).toBeLessThanOrEqual(4);
    expect(Object.keys(sample.files)).toContain(sample.open);
    lab = await openLab(sample);
    if (filesWithBlank(sample.files).length === 0) lab.session.setFiles(sample.files);
    await lab.settle();
    expect([...lab.achieved], "はじめから達成しているミッション").toEqual([]);
    for (const { steps } of sample.missions.filter(({ onStart }) => onStart)) for (const step of steps) await lab.run(step);

    lab.session.setFiles({ ...sample.files, ...sample.answer });
    await lab.settle();
    expect(lab.state().problems, "答えのコードのエラー").toEqual([]);
    for (const { steps } of sample.missions.filter(({ onStart }) => !onStart)) for (const step of steps) await lab.run(step);
    expect([...lab.achieved].sort()).toEqual(sample.missions.map(({ id }) => id).sort());
  });
});

/** 答えのコードは、写して自分のプロジェクトで使われる。枠の中では起きにくいことも確かめる */
describe("答えのコードを、自分のプロジェクトへ写したとき", () => {
  const openAnswer = async (sample: ReactSample): Promise<TestLab> => {
    lab = await openLab(sample);
    lab.session.setFiles({ ...sample.files, ...sample.answer });
    await lab.settle();
    return lab;
  };

  it.each<[string, ReactSample, Record<string, string>, string]>([
    ["お問い合わせ", PORTFOLIO_CONTACT, { お名前: "鈴木 花", メールアドレス: "hana@example.com", 内容: "相談です" }, "送信する"],
    ["Todo", API_POST, { やること: "写真を選ぶ" }, "追加"],
  ])("%s: 通信が切れていても、エラーの文を出し、書いた内容を残して、もう一度押せる", async (_, sample, values, button) => {
    const { run, state, document } = await openAnswer(sample);
    await run({ api: sample.apis?.[0].url ?? "", mode: "offline" });
    for (const [label, value] of Object.entries(values)) await run({ fill: label, value });
    await run({ click: button });
    expect(state().requests.at(-1)).toMatchObject({ method: "POST", status: "offline" });
    expect(document().querySelector('[role="alert"]')?.textContent).toContain("できませんでした。もう一度");
    expect([...document().querySelectorAll("input")].map(({ value }) => value)).toEqual(Object.values(values));
    expect(document().querySelector("button")).toMatchObject({ disabled: false, textContent: button });
    expect(state().problems).toEqual([]);
  });

  it.each(SAMPLES.map((sample) => [sample.id, sample] as const))("%s: JSONを送るときは、Content-Typeを付ける", (_, { files, answer }) => {
    for (const code of [...Object.values(files), ...Object.values(answer)])
      expect(code.split("'Content-Type': 'application/json'").length).toBe(code.split("body: JSON.stringify").length);
  });

  it("押せないボタンの見た目は、枠ではなく、見本のCSSが付ける", async () => {
    const { document } = await openAnswer(BUTTON_API);
    const looks = [...document().querySelectorAll("button")].map((button) => {
      const { opacity } = button.ownerDocument.defaultView!.getComputedStyle(button);
      return [button.textContent, opacity];
    });
    expect(looks.filter(([, opacity]) => Number(opacity || 1) < 1).map(([text]) => text)).toEqual(["売り切れ"]);
  });
});
