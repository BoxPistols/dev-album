import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { initSync } from "@tutorials/rust/meisai/docs/pkg/meisai.js";
import appSource from "@tutorials/rust/meisai/src/csv.rs?raw";
import { ROLES, checkHeader, splitHeader } from "./header";

const WASM = resolve(
  import.meta.dirname,
  "../../../../../tutorials/rust/meisai/docs/pkg/meisai_bg.wasm",
);

describe("見出しを調べる図", () => {
  beforeAll(() => {
    initSync({ module: readFileSync(WASM) });
  });

  it("探す名前は、図が動かすアプリのものと同じ", () => {
    for (const { names } of ROLES) {
      expect(names.length).toBeGreaterThan(0);
      for (const name of names) expect(appSource).toContain(`"${name}"`);
    }
  });

  it("順番や名前が違っても、使う列の番号が分かる", () => {
    expect(checkHeader("日付,店名,金額")).toEqual({
      found: { date: 0, shop: 1, yen: 2 },
    });
    expect(checkHeader("ご利用者,ご利用日,ご利用先,ご利用金額(円)")).toEqual({
      found: { date: 1, shop: 2, yen: 3 },
    });
    // 店名に使える列が2つあるときは、先にあるほう
    expect(checkHeader("ご利用金額,ご利用内容,ご利用場所,年月日")).toEqual({
      found: { date: 3, shop: 1, yen: 0 },
    });
    expect(checkHeader('"利用日","店名, 商品名","金額"').found).toEqual({
      date: 0,
      shop: 1,
      yen: 2,
    });
  });

  it("足りない列があれば、そこまでに見つけた列と、Rustの理由が分かる", () => {
    expect(checkHeader("利用日,利用店名,支払総額")).toEqual({
      found: { date: 0, shop: 1 },
      error: "「金額」の列が見つかりません",
    });
    expect(checkHeader("利用日,支払総額,金額")).toEqual({
      found: { date: 0 },
      error: "「店名」の列が見つかりません",
    });
    expect(checkHeader("会員番号,1234-5678")).toEqual({
      found: {},
      error: "「日付」の列が見つかりません",
    });
    expect(checkHeader("")).toEqual({ found: {}, error: "明細が空です" });
  });

  it("列が多くても、番号が合う", () => {
    // 明細を丸ごと貼ると、改行が無くなり、列の多い1行になる
    const long = `${"備考,".repeat(200)}金額,利用先,日付${",備考".repeat(2000)}`;
    expect(splitHeader(long)).toHaveLength(2203);
    expect(checkHeader(long)).toEqual({
      found: { date: 202, shop: 201, yen: 200 },
    });
    expect(() => checkHeader(`${"備考,".repeat(2000)}日付`)).not.toThrow();
  });
});
