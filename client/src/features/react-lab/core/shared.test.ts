import { afterEach, describe, expect, it } from "vitest";
import type { ReactSample } from "../types";
import { isHome, SHARED_PREFIX, SharedLink, withSaved } from "./shared";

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

const stops: (() => void)[] = [];
afterEach(() => stops.splice(0).forEach((stop) => stop()));

/** 枠を1つ開き、ほかの枠から届いた内容を記録する */
function openLab(store: ReturnType<typeof memoryStore>, sample = SAMPLE) {
  const link = new SharedLink(sample, store);
  const got: object[] = [];
  stops.push(link.follow((files) => got.push(files)));
  return { link, got };
}

describe("ページをまたいで引き継ぐファイル", () => {
  it("書いた内容を残し、次に開いたときに重ねる", () => {
    const store = memoryStore();
    openLab(store).link.save({ ...SAMPLE.files, [PROFILE]: MINE, "src/App.tsx": "changed" });
    expect([...store.map]).toEqual([[SHARED_PREFIX + PROFILE, MINE]]);
    expect(withSaved(SAMPLE, store)).toEqual({ [PROFILE]: MINE, "src/App.tsx": "app" });
  });

  it("はじめの内容に戻すと、残した物も消える", () => {
    const store = memoryStore();
    const { link } = openLab(store);
    link.save({ [PROFILE]: MINE });
    link.save(SAMPLE.files);
    expect(store.map.size).toBe(0);
  });

  it("引き継ぎの無い見本では、何も残さない", () => {
    const store = memoryStore();
    openLab(store, { ...SAMPLE, shared: undefined }).link.save({ [PROFILE]: MINE });
    expect(store.map.size).toBe(0);
  });

  it("保存できないブラウザでも、はじめの内容で動く", () => {
    const refuse = () => {
      throw new Error("denied");
    };
    const link = new SharedLink(SAMPLE, { getItem: refuse, setItem: refuse, removeItem: refuse });
    expect(link.start()).toEqual(SAMPLE.files);
    expect(() => link.save({ [PROFILE]: MINE })).not.toThrow();
    expect(link.start()[PROFILE]).toBe(MINE);
  });
});

describe("同じページに並んだ枠", () => {
  it("1つで書いた内容が、ほかの枠へ届く。書いた枠には戻らない", () => {
    const store = memoryStore();
    const [one, two] = [openLab(store), openLab(store)];
    one.link.save({ ...SAMPLE.files, [PROFILE]: MINE });
    expect(two.got).toEqual([{ [PROFILE]: MINE }]);
    expect(one.got).toEqual([]);
    expect(two.link.start()[PROFILE]).toBe(MINE);
  });

  it("受け取った内容のまま操作しても、残した物は変わらない", () => {
    const store = memoryStore();
    const [one, two] = [openLab(store), openLab(store)];
    one.link.save({ [PROFILE]: MINE });
    two.link.save(two.link.start());
    expect(store.map.get(SHARED_PREFIX + PROFILE)).toBe(MINE);
  });

  it("別のタブに残っていた古い枠は、書き換えない限り上書きしない", () => {
    const store = memoryStore();
    const old = new SharedLink(SAMPLE, store);
    openLab(store).link.save({ [PROFILE]: MINE });
    old.save(SAMPLE.files);
    expect(store.map.get(SHARED_PREFIX + PROFILE)).toBe(MINE);
  });
});

it("名前を書く枠だけが、「はじめから」で書いた内容を消す", () => {
  expect(isHome(SAMPLE)).toBe(true);
  expect(isHome({ ...SAMPLE, open: "src/App.tsx" })).toBe(false);
  expect(isHome({ ...SAMPLE, shared: undefined })).toBe(false);
});
