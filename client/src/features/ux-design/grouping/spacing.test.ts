import { describe, expect, it } from "vitest";
import { judge, visibleGaps } from "./spacing";

const base = { inner: 12, outer: 12, leading: 1.5, size: 14 };

describe("余白とまとまり", () => {
  it("行間の空きは、中と外の両方に足される", () => {
    expect(visibleGaps(base)).toEqual({ inner: 19, outer: 19 });
    expect(visibleGaps({ ...base, leading: 2 })).toEqual({
      inner: 26,
      outer: 26,
    });
  });

  it("比で、まとまりの見え方が決まる", () => {
    expect(judge(base).grouping).toBe("same");
    expect(judge({ ...base, outer: 4 }).grouping).toBe("reversed");
    expect(judge({ ...base, outer: 24 }).grouping).toBe("weak");
    expect(judge({ ...base, inner: 4, outer: 32 }).grouping).toBe("clear");
  });

  it("行間だけを広げると、同じ余白でも比が下がる", () => {
    const tight = judge({ ...base, inner: 4, outer: 20, leading: 1.2 });
    const loose = judge({ ...base, inner: 4, outer: 20, leading: 2 });
    expect(tight.grouping).toBe("clear");
    expect(loose.grouping).toBe("weak");
  });
});
