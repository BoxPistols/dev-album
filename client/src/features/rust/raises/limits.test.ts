import { beforeAll, describe, expect, it } from "vitest";
import { loadMeisai } from "../core/load-meisai";
import { analyze, analyzeFiles } from "../core/meisai";

const HEAD = "日付,店名,金額";
const csv = (...rows: string[]) => [HEAD, ...rows].join("\n");

/** 6月から、毎月同じ日に払った行 */
const monthly = (shop: string, yens: number[]) =>
  yens.map((yen, i) => `2026/${i + 6}/03,${shop},${yen}`);

describe("「見つけるもの・見つけないもの」の表", () => {
  beforeAll(loadMeisai);

  it("毎月変わる金額と、年に1回の支払いは、店ごとの合計にだけ出る", () => {
    const report = analyze(
      csv(
        ...monthly("電気", [4100, 5200, 6900, 6300, 4800]),
        "2026/08/10,年会費,11000",
      ),
    );
    expect(report.recurring).toEqual([]);
    expect(report.raises).toEqual([]);
    expect(report.shops.map(({ name }) => name)).toEqual(["電気", "年会費"]);
  });

  it("毎月払いから年払いに変えると、次の月に払ったときだけ、値上げに出る", () => {
    // 9月の別の店の行が無いと、明細が8月で終わり、8月20日の確かめに意味が無くなる
    const raisesOn = (day: string) =>
      analyze(
        csv(
          ...monthly("動画", [990, 990, 990]),
          `2026/${day},動画,9900`,
          "2026/09/12,スーパー,3000",
        ),
      ).raises;
    expect(raisesOn("08/20")).toEqual([]);
    expect(raisesOn("09/03")).toEqual([
      { shop: "動画", before: 990, after: 9900, since: "2026-09" },
    ]);
    expect(raisesOn("10/03")).toEqual([]);
  });

  it("何度も買う店は、同じ金額が3か月続くと、毎月の支払いに出る", () => {
    const coffee = monthly("コンビニ", [150, 150, 150]);
    const { recurring } = analyze(csv(...coffee, "2026/08/20,コンビニ,820"));
    expect(recurring).toEqual([{ shop: "コンビニ", yen: 150, months: 3 }]);
    const raisesWith = (...next: string[]) =>
      analyze(csv(...coffee, "2026/08/20,コンビニ,820", ...next)).raises;
    // 次の月の新しい金額が1つだけで、それより高い
    expect(raisesWith("2026/09/12,コンビニ,702")).toHaveLength(1);
    expect(
      raisesWith("2026/09/12,コンビニ,702", "2026/09/20,コンビニ,320"),
    ).toEqual([]);
  });

  /** 9月に980円から1,080円へ上がった支払いに、同じ店の行を足して、値上げを探す */
  const raisesWith = (...rows: string[]) =>
    analyze(
      csv(...monthly("アプリ", [980, 980, 980, 1080, 1080]), ...rows),
    ).raises.map(({ before, after }) => [before, after]);
  const other = (yen: number) => monthly("アプリ", [yen, yen, yen]);

  it("値上げの月か、そのあとの月に、前の金額も払ったときは、値上げに出ない", () => {
    expect(raisesWith()).toEqual([[980, 1080]]);
    for (const month of ["09", "10", "12"]) {
      expect(raisesWith(`2026/${month}/20,アプリ,980`), month).toEqual([]);
    }
  });

  it("値上げの月に、新しい金額が2つ以上あるときは、値上げに出ない", () => {
    expect(raisesWith("2026/09/20,アプリ,480")).toEqual([]);
    // 2つの契約が、別々の新しい金額になった
    expect(raisesWith(...other(130), "2026/09/03,アプリ,150")).toEqual([]);
    expect(raisesWith(...other(500), "2026/09/03,アプリ,300")).toEqual([]);
  });

  it("同じ金額の契約が2つあると、1つの支払いとみなし、合計には2つ分が入る", () => {
    const rows = monthly("アプリ", [980, 980, 980, 1080, 1080, 1080]);
    const once = analyze(csv(...rows));
    const twice = analyze(csv(...rows, ...rows));
    expect(once.recurring).toEqual([{ shop: "アプリ", yen: 1080, months: 3 }]);
    expect(once.raises).toHaveLength(1);
    expect(twice.recurring).toEqual(once.recurring);
    expect(twice.raises).toEqual(once.raises);
    expect(twice.shops).toEqual([{ name: "アプリ", yen: 6180 * 2 }]);
  });

  it("同じ月に別の契約を解約しても、決まりに合うもののうち、高いほうの値上げだけが出る", () => {
    expect(raisesWith(...other(130))).toEqual([[980, 1080]]);
    expect(raisesWith(...other(1500))).toEqual([[980, 1080]]);
    // 1,080円に近いのは1,100円だが、値下げになるので選ばれない
    expect(raisesWith(...other(1100))).toEqual([[980, 1080]]);
  });

  it("同じ店の別の契約・返金・買い物があっても、値上げは見つかる", () => {
    const { raises } = analyze(
      csv(
        ...monthly("アプリ", [980, 980, 980, 1080]),
        ...monthly("アプリ", [130, 130, 130, 130]),
        "2026/08/20,アプリ,480",
        "2026/09/05,アプリ,-980",
      ),
    );
    expect(raises).toEqual([
      { shop: "アプリ", before: 980, after: 1080, since: "2026-09" },
    ]);
  });

  it("年が2桁の行は、飛ばして番号を出す", () => {
    const report = analyze(csv("26/10/05,本の店,300", "2026/10/06,喫茶,450"));
    expect(report).toMatchObject({ count: 1, skipped: [2] });
  });

  it("改行の前だけで3つの列がそろうと集計に入り、続きの行の番号が出る", () => {
    const memo = [
      `${HEAD},備考`,
      '2026/10/05,本の店,300,"メモ1',
      'メモ2"',
      "2026/10/06,喫茶,450,",
    ].join("\n");
    expect(analyze(memo)).toMatchObject({ count: 2, skipped: [3] });
  });

  it("2つ目の表も、1つ目の見出しの順番で読む", () => {
    const report = analyze(
      csv(
        "2026/10/05,家電の店,60000",
        "",
        "分割払いの内訳",
        "支払日,店名,今回の額,残り",
        "2026/10/27,家電の店,20000,40000",
      ),
    );
    expect(report.shops).toEqual([{ name: "家電の店", yen: 80000 }]);
  });

  it("同じ月を2つ選ぶと、合計だけが変わる", () => {
    const month = (i: number) => ({
      name: `${i + 6}月.csv`,
      text: csv(monthly("動画", [990, 990, 990, 1290, 1290, 1290])[i]),
    });
    const files = [0, 1, 2, 3, 4, 5].map(month);
    const once = analyzeFiles(files).report;
    for (const twice of files) {
      const report = analyzeFiles([...files, twice]).report;
      expect(report.recurring).toEqual(once.recurring);
      expect(report.raises).toEqual(once.raises);
      expect(report.months).not.toEqual(once.months);
    }
  });

  it("途中の月を選び忘れると、毎月の支払いや値上げが出ないことがあり、月ごとの合計で気づける", () => {
    const year = (raised: number) =>
      Array.from({ length: 12 }, (_, i) => ({
        name: `${i + 1}月.csv`,
        text: csv(`2026/${i + 1}/03,動画,${i + 1 < raised ? 990 : 1290}`),
      }));
    for (let missed = 2; missed < 12; missed++) {
      const without = (raised: number) =>
        analyzeFiles(year(raised).filter((_, i) => i + 1 !== missed)).report;
      const { recurring, months } = without(13);
      expect(recurring.length > 0, `${missed}月`).toBe(12 - missed >= 3);
      expect(months.map(({ name }) => name)).not.toContain(
        `2026-${String(missed).padStart(2, "0")}`,
      );
      for (let raised = 4; raised <= 12; raised++) {
        const hidden = missed <= raised && raised <= missed + 3;
        expect(
          without(raised).raises,
          `${missed}月が無く、${raised}月に上がった`,
        ).toHaveLength(hidden ? 0 : 1);
      }
    }
  });
});
