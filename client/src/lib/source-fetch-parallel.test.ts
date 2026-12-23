import { describe, expect, it } from "vitest";
// @ts-expect-error -- .mjsの素のJSを型定義なしで読む
import { forEachByHost } from "../../../scripts/lib/source-fetch.mjs";

const tick = () => new Promise(resolve => setTimeout(resolve, 5));

describe("出典の並行取得", () => {
  it("同じホストは重ならず、別のホストは並行に進み、全件を1回ずつ処理する", async () => {
    const urls = ["a", "b", "c"].flatMap(h =>
      [1, 2, 3].map(n => `https://${h}.example/${n}`)
    );
    const running = new Map<string, number>();
    const seen: string[] = [];
    let maxHosts = 0;

    await forEachByHost(
      urls,
      (url: string) => url,
      async (url: string) => {
        const { host } = new URL(url);
        expect(running.has(host)).toBe(false);
        running.set(host, 1);
        maxHosts = Math.max(maxHosts, running.size);
        await tick();
        running.delete(host);
        seen.push(url);
      },
      2
    );

    expect(seen.toSorted()).toEqual(urls);
    expect(maxHosts).toBe(2);
  });

  it("処理が投げた例外を握りつぶさない", async () => {
    await expect(
      forEachByHost(
        ["https://a.example/"],
        (url: string) => url,
        async () => {
          throw new Error("失敗");
        }
      )
    ).rejects.toThrow("失敗");
  });
});
