import { describe, expect, it } from "vitest";
import { packFiles, unpackFiles } from "./solved-files";

const files = [
  { name: "App.vue", code: "<template>___</template>" },
  { name: "Item.vue", code: "<template>Item</template>" },
];

describe("解いたファイルの記録", () => {
  it("まとめて戻すと、同じ中身になる", () => {
    const solved = files.map((file) => ({ ...file, code: `${file.code}!` }));
    expect(unpackFiles(packFiles(solved), files)).toEqual(solved);
  });

  it("使えない記録は、無いものとして扱う", () => {
    expect(unpackFiles(null, files)).toBeNull();
    expect(unpackFiles("<template>", files)).toBeNull();
    expect(unpackFiles("null", files)).toBeNull();
    expect(unpackFiles('{"App.vue":"a"}', files)).toBeNull();
  });
});
