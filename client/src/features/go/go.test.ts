import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { Fix } from "@/features/course/ui/FixLab";
import { SEEN, TITLES, tracePickNew } from "./collections/seen";
import wasmRecord from "./core/wasm-input.json";
import type { ParsedFeed } from "./core/koshin";
import { readKoshin } from "./core/load-koshin";
import { runInput, snippetInput, wasmInput } from "./core/record-input";
import type { RecordedFile, RunSpec } from "./core/records";
import { COMMON_PATHS, EXAMPLES, traceDiscover } from "./discover/trace";
import { FAILURES } from "./errors/layers";
import { RUNS as ERROR_RUNS } from "./errors/data";
import { RUNS as FETCH_RUNS } from "./fetch/data";
import { fullUrl } from "./fetch/full-url";
import { traceLine } from "./functions/line";
import { START, post, toggleClosed, update } from "./generics/history";
import { RUNS as PARALLEL_RUNS } from "./goroutines-channels/data";
import {
  PRACTICE_SITES,
  schedule,
  totalOf,
} from "./goroutines-channels/schedule";
import { RUNS as LIMIT_RUNS } from "./context-sync/data";
import { EXCHANGES, handlerOf } from "./http-server/requests";
import { EXAMPLES as FEEDS, caseLine, rootName } from "./interfaces/shape";
import * as watch from "./notify/watch";
import { FIELDS, TYPE_SOURCE, XML_SOURCE, lineOf } from "./structs-methods/map";
import { AGO_SOURCE, PASSED, traceAgo } from "./syntax/ago";
import { BOARDS, TEST_ROWS } from "./testing/data";
import errorsSource from "@tutorials/go/koshin/errors.go?raw";
import practiceSource from "@tutorials/go/practice/sites.go?raw";
import mainJs14 from "@tutorials/go/step-14-http-server/web/main.js?raw";
import mainJs15 from "@tutorials/go/step-15-notify/web/main.js?raw";

const TUTORIALS = resolve(import.meta.dirname, "../../../../tutorials/go");

const sources = import.meta.glob<{ SOURCES: Record<string, string> }>(
  "./*/snippets.ts",
  { eager: true },
);
const runs = import.meta.glob<{ RUNS: Record<string, RunSpec> }>(
  "./*/runs.ts",
  { eager: true },
);
const recorded = import.meta.glob<{ default: RecordedFile }>(
  "./*/recorded.json",
  { eager: true },
);
const data = import.meta.glob<{ FIXES?: Record<string, Fix> }>("./*/data.ts", {
  eager: true,
});

describe("コード例とターミナルの記録", () => {
  // 違うときは`pnpm check:go --write`で取り直す
  it.each(Object.keys(recorded))("%sは、いまのコードで取った記録", (path) => {
    const folder = path.replace("recorded.json", "");
    const record = recorded[path].default;
    const inputs = (entries: Record<string, { input: string }>) =>
      Object.fromEntries(
        Object.entries(entries).map(([id, entry]) => [id, entry.input]),
      );
    expect(inputs(record.snippets)).toEqual(
      Object.fromEntries(
        Object.entries(sources[`${folder}snippets.ts`]?.SOURCES ?? {}).map(
          ([id, source]) => [id, snippetInput(source)],
        ),
      ),
    );
    expect(inputs(record.runs)).toEqual(
      Object.fromEntries(
        Object.entries(runs[`${folder}runs.ts`]?.RUNS ?? {}).map(
          ([id, spec]) => [id, runInput(spec, TUTORIALS)],
        ),
      ),
    );
  });

  it("演習は、直す前がエラーで、動く直し方と動かない直し方の両方がある", () => {
    const fixes = Object.values(data).flatMap(({ FIXES }) =>
      Object.values(FIXES ?? {}),
    );
    expect(fixes.length).toBeGreaterThan(0);
    for (const fix of fixes) {
      expect(fix.broken.result.kind, fix.title).not.toBe("ok");
      const kinds = fix.choices.map((c) => c.snippet.result.kind === "ok");
      expect(new Set(kinds), fix.title).toEqual(new Set([true, false]));
    }
  });
});

describe("更新チェッカー（WebAssembly）と、同じ答えを出す図", () => {
  let parse: (text: string, now: number) => ParsedFeed;
  beforeAll(async () => {
    parse = await readKoshin();
  });
  const read = (text: string, now = Date.UTC(2026, 11, 23, 3)) => {
    const feed = parse(text, now);
    if (feed.error !== undefined) throw new Error(feed.error);
    return feed;
  };

  it("wasmは、いまのGoのコードから作ったもの", () => {
    // 違うときは`pnpm build:go`で作り直す
    expect(wasmRecord.input).toBe(wasmInput(TUTORIALS));
  });

  it("STEP 3の図は、Goのagoと同じ文を出す", () => {
    const now = Date.UTC(2026, 11, 23, 3);
    const lines = AGO_SOURCE.split("\n");
    for (const { seconds } of PASSED) {
      const date = new Date(now - seconds * 1000).toUTCString();
      const { items } = read(
        `<rss><channel><item><title>1</title><pubDate>${date}</pubDate></item></channel></rss>`,
        now,
      );
      const { text, line } = traceAgo(seconds);
      // 日付は、動かすPCの時刻の設定で1日ずれることがある
      if (seconds < 7 * 86_400) expect(text).toBe(items[0].ago);
      const unit = /秒|分|時間|日前|今/.exec(text)?.[0] ?? "Format";
      expect(lines.slice(line - 1, line + 1).join("\n")).toContain(unit);
    }
  });

  it("STEP 7の例は、図で当てはまる行のとおりに読める", () => {
    const [rss, atom, rdf, page] = FEEDS.map(({ value }) => value);
    expect([rss, atom, rdf, page].map(rootName)).toEqual([
      "rss",
      "feed",
      "RDF",
      "html",
    ]);
    expect(
      new Set([rss, atom, rdf, page].map((v) => caseLine(rootName(v)))),
    ).toHaveProperty("size", 4);
    expect([rss, atom, rdf].map((v) => read(v).items.length)).toEqual([
      2, 2, 1,
    ]);
    expect(parse(page, 0).error).toBe("記事の一覧（フィード）ではありません");
  });

  it("STEP 8の図の文は、実際に出る文と同じ", () => {
    for (const { label, shown } of FAILURES) {
      if (label === "文字コードが違う") {
        const text = '<?xml version="1.0" encoding="Shift_JIS"?><rss></rss>';
        expect(parse(text, 0).error).toBe(shown);
      } else {
        expect(ERROR_RUNS.reasons.output).toContain(shown);
      }
    }
  });
});

describe("そのほかの図", () => {
  it("STEP 4: 1行を、場所と名前に分ける", () => {
    const values = (line: string) => {
      const { skipped, place, name } = traceLine(line);
      return [place, name, !skipped];
    };
    expect(values(" a.xml  駅前カフェ ")).toEqual([
      "a.xml",
      "駅前カフェ",
      true,
    ]);
    expect(values("a.xml　駅前　カフェ")).toEqual([
      "a.xml",
      "駅前 カフェ",
      true,
    ]);
    expect(values("a.xml")).toEqual(["a.xml", "a.xml", true]);
    expect(values("  ")).toEqual(["", "", false]);
    expect(values("# メモ")).toEqual(["", "", false]);
  });

  it("STEP 5: 前に見た記事を除く", () => {
    const steps = tracePickNew(TITLES, SEEN);
    expect(steps.at(-1)?.fresh).toEqual(TITLES.slice(0, 2));
    expect(tracePickNew(["1", "1"], []).at(-1)?.fresh).toEqual(["1"]);
  });

  it("STEP 6: 選べる項目の行が、XMLと型の両方にある", () => {
    for (const { xml, type } of FIELDS) {
      expect(lineOf(XML_SOURCE, xml), xml).toBeGreaterThan(0);
      expect(lineOf(TYPE_SOURCE, type), type).toBeGreaterThan(0);
    }
  });

  it("STEP 9: 記事のURLを、開ける形にする", () => {
    const base = "https://cafe.example/blog/feed.xml";
    expect(fullUrl(base, "/news/1")).toBe("https://cafe.example/news/1");
    expect(fullUrl(base, "winter.html")).toBe(
      "https://cafe.example/blog/winter.html",
    );
    expect(fullUrl(base, "javascript:alert(1)")).toBe("");
    expect(fullUrl(base, "")).toBe("");
  });

  it("STEP 10・11: 待ち時間は練習用のサイトと同じで、合計は記録と同じ", () => {
    const delays = [
      ...practiceSource.matchAll(/name: "(.+?)".+delay: (\d+) \* time.Milli/g),
    ].map(([, name, ms]) => ({ name, delay: Number(ms) / 1000 }));
    expect(PRACTICE_SITES).toEqual(delays);
    const total = (limit?: number) =>
      `4サイトを${totalOf(schedule(PRACTICE_SITES, limit)).toFixed(1)}秒`;
    expect(FETCH_RUNS.fetch.output).toContain(total(1));
    expect(PARALLEL_RUNS.parallel.output).toContain(total());
    expect(LIMIT_RUNS.order.output).toContain(total(4));
    const silent = { name: "", delay: Infinity };
    const sites = [...PRACTICE_SITES, silent];
    expect(totalOf(schedule(sites, 4, 10))).toBe(10.3);
    expect(totalOf(schedule(Array(5).fill(silent), 4, 10))).toBe(20);
  });

  it("STEP 12: 初めは既読で覚え、増えた記事を未読で足す", () => {
    const first = update(START);
    expect(first.items.map((item) => item.unread)).toEqual([false]);
    const second = update(post(first));
    expect(second.items.map((item) => item.unread)).toEqual([true, false]);
    expect(update(toggleClosed(second)).items).toEqual(second.items);
  });

  it("STEP 13: 決まりを壊すと、テストが1つだけ失敗する", () => {
    const names = TEST_ROWS.map(([name]) => name);
    for (const { label, change, tests } of BOARDS) {
      expect(tests.map((test) => test.name)).toEqual(names);
      const failed = tests.filter((test) => !test.ok);
      expect(failed.length, label).toBe(change ? 1 : 0);
      for (const { reason } of failed) expect(reason).toMatch(/_test\.go:\d+/);
    }
  });

  it("STEP 14: どの操作にも、受け持つコードがある", () => {
    for (const exchange of EXCHANGES) {
      const code = handlerOf(exchange);
      expect(code.match(/HandleFunc/g)).toHaveLength(1);
      expect(code.endsWith("\n})")).toBe(true);
      const call = /^app\.\w+/.exec(exchange.work)![0];
      if (exchange.method !== "GET") expect(code).toContain(`${call}(`);
      if (exchange.status === 400) {
        const { error } = JSON.parse(exchange.reply) as { error: string };
        expect(errorsSource).toContain(`"${error}"`);
      }
    }
  });

  it("STEP 15: 時間が来るたびに確かめ、合図で終わる", () => {
    const later = watch.tick(watch.tick(watch.START));
    expect(later.output).toEqual([
      expect.stringMatching(/^9:00 .+0件$/),
      expect.stringMatching(/^9:30 .+0件$/),
      expect.stringMatching(/^10:00 .+1件$/),
    ]);
    const stopped = watch.interrupt(later);
    expect(stopped.output.at(-1)).toBe("止めました");
    expect(watch.tick(stopped)).toBe(stopped);
  });

  it("STEP 15: 置き換える行より上のmain.jsは、前のSTEPと同じ", () => {
    const before = (source: string) =>
      source.split("/** 開いてあるサイトのURL");
    expect(before(mainJs14)).toHaveLength(2);
    expect(before(mainJs15)[0]).toBe(before(mainJs14)[0]);
  });

  it("STEP 17: 見つかったところで探すのをやめる", () => {
    expect(COMMON_PATHS).toHaveLength(6);
    const counts = EXAMPLES.map((example) => traceDiscover(example).length);
    expect(counts).toEqual([2, 1, 4, 7]);
  });
});
