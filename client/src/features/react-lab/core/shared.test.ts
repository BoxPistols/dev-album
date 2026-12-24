import { describe, expect, it } from "vitest";
import type { ReactSample } from "../types";
import { saveShared, SHARED_PREFIX, withSaved } from "./shared";

const PROFILE = "src/data/profile.ts";
const FIRST = "export const name = 'はじめ';";
const MINE = "export const name = 'わたし';";

const SAMPLE: ReactSample = {
  id: "sample",
  title: "",
  lead: "",
  open: PROFILE,
  files: { [PROFILE]: FIRST, "src/App.tsx": "app" },
  shared: [PROFILE],
  missions: [],
  answer: {},
};

function memoryStore() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
  };
}

describe("ページをまたいで引き継ぐファイル", () => {
  it("書いた内容を残し、次に開いたときに重ねる", () => {
    const store = memoryStore();
    saveShared(SAMPLE, { ...SAMPLE.files, [PROFILE]: MINE, "src/App.tsx": "changed" }, store);
    expect([...store.map]).toEqual([[SHARED_PREFIX + PROFILE, MINE]]);
    expect(withSaved(SAMPLE, store)).toEqual({ [PROFILE]: MINE, "src/App.tsx": "app" });
  });

  it("はじめの内容に戻すと、残した物も消える", () => {
    const store = memoryStore();
    saveShared(SAMPLE, { [PROFILE]: MINE }, store);
    saveShared(SAMPLE, SAMPLE.files, store);
    expect(store.map.size).toBe(0);
  });

  it("引き継ぎの無い見本では、何も残さない", () => {
    const store = memoryStore();
    saveShared({ ...SAMPLE, shared: undefined }, { [PROFILE]: MINE }, store);
    expect(store.map.size).toBe(0);
  });

  it("保存できないブラウザでも、はじめの内容で動く", () => {
    const refuse = () => {
      throw new Error("denied");
    };
    const store = { getItem: refuse, setItem: refuse, removeItem: refuse };
    expect(() => saveShared(SAMPLE, { [PROFILE]: MINE }, store)).not.toThrow();
    expect(withSaved(SAMPLE, store)).toEqual(SAMPLE.files);
  });
});
