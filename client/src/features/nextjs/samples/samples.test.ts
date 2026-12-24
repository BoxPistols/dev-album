// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";
import { stepProblem } from "../core/controls";
import { applyFiles, checkPath } from "../core/files";
import type { NextSample, Step } from "../core/types";
import { openLab, type Lab } from "../testing/harness";
import { checkBand } from "../timeline/core";
import type { BandSample } from "../timeline/types";
import { CLIENT_BUTTON, CLIENT_CHILDREN } from "./client-components";
import { SETUP_FIRST_PAGE } from "./first";
import { LAYOUT_ACTIVE } from "./layout";
import { FETCH_CACHE, FETCH_STREAM } from "./data-fetching";
import { ERROR_RETRY, LOADING_SKELETON } from "./loading-error";
import { NEXT15_AFTER } from "./next15";
import { NEXT16_CACHE_COMPONENTS } from "./next16";
import { META_CARD } from "./optimization";
import { PPR_TIMING } from "./ppr";
import { PROXY_HEADER } from "./proxy";
import { ROUTE_CONTACT } from "./route-handlers";
import { RSC_SECRET } from "./rsc";
import { ACTION_STATE, ACTION_TODO, ACTION_TRUST } from "./server-actions";

/**
 * すべての見本を、画面と同じ仕組みで動かして確かめる。
 * samples/にファイルを足すだけで、この検査の対象になる。
 */

const isSample = (value: unknown): value is NextSample =>
  typeof value === "object" && value !== null && "missions" in value && "answer" in value;

const isBand = (value: unknown): value is BandSample => typeof value === "object" && value !== null && "plans" in value;

const exported = Object.values(import.meta.glob<Record<string, unknown>>(["./*.ts", "!./*.test.ts"], { eager: true })).flatMap(
  (module) => Object.values(module),
);
const samples = exported.filter(isSample);
const bands = exported.filter(isBand);

let lab: Lab | null = null;
afterEach(() => lab?.close());

const errorsOf = ({ state }: Lab) => state().problems.filter(({ warning }) => !warning);

describe("見本の書き方", () => {
  it("名前が重ならない", () => {
    const ids = [...samples, ...bands].map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(samples.map((sample) => [sample.id, sample] as const))("%s: ミッションの数と、候補のファイルがそろっている", (_, sample) => {
    const { missions, templates = [], files, open, manageFiles } = sample;
    expect(missions.length).toBeGreaterThanOrEqual(2);
    expect(missions.length).toBeLessThanOrEqual(4);
    expect(new Set(missions.map(({ id }) => id)).size).toBe(missions.length);
    // 達成までの操作は、どれも学習者が画面から行える
    expect(missions.flatMap(({ steps }) => steps.map((step) => stepProblem(step, sample))).filter(Boolean)).toEqual([]);
    if (open) expect(files).toHaveProperty([open]);
    // 候補は、足せる名前だけを並べる。足す・消す操作が無い見本では使わない
    for (const { path } of templates) expect(checkPath(path, files)).toBeNull();
    if (templates.length > 0) expect(manageFiles).toBe(true);
    const added = Object.keys(sample.answer).filter((path) => !(path in files));
    if (added.length > 0) expect(manageFiles).toBe(true);
  });
});

describe("時間の帯の見本", () => {
  it.each(bands.map((band) => [band.id, band] as const))("%s: 時刻と説明がそろっている", (_, band) => {
    expect(checkBand(band)).toEqual([]);
  });

  it("毎回変わる在庫は、どの返し方でも、前もって作ってあると示さない", () => {
    const stock = PPR_TIMING.plans.map(({ parts }) => parts.find(({ label }) => label.includes("毎回変わる"))?.stages.map(([, stage]) => stage));
    expect(stock).toHaveLength(3);
    for (const stages of stock) {
      expect(stages?.[0]).toBe("server");
      expect(stages).not.toContain("build");
    }
  });
});

/** 1つのファイルを書き換える操作 */
const write = (path: string, code: string): Step => ({ edit: { [path]: code } });
const PAGE = "app/page.tsx";

describe("はじめのコードから、文のとおりの順に操作する", () => {
  it("force-cacheのあとでrevalidateに変えても、期限の前後を見られる", async () => {
    const { files } = FETCH_CACHE;
    const call = (options: string) => files[PAGE].replace(/fetch\("([^"]+)"\)/, `fetch("$1", ${options})`);
    const steps: Step[] = [
      { reload: true },
      { reload: true },
      write(PAGE, call('{ cache: "force-cache" }')),
      { reload: true },
      write(PAGE, call("{ next: { revalidate: 10 } }")),
      { clock: 10 },
      { reload: true },
      { reload: true },
    ];
    lab = await openLab(FETCH_CACHE);
    const seen: string[] = [];
    for (const step of steps) {
      await lab.run(step);
      seen.push(/在庫は(\d+)冊/.exec(lab.state().text)?.[1] ?? "");
    }
    expect(seen).toEqual(["29", "28", "27", "27", "26", "26", "26", "25"]);
    expect([...lab.achieved()].sort()).toEqual(["every-time", "expire", "keep"]);
  });

  it("1つのSuspenseで囲んだだけでは、別々に囲んだことにならない", async () => {
    lab = await openLab(FETCH_STREAM);
    for (const step of FETCH_STREAM.missions[0].steps) await lab.run(step);
    expect([...lab.achieved()]).toEqual(["wrap"]);
  });

  it("鍵の入ったファイルが、直すまではブラウザに届いた物に並ぶ", async () => {
    lab = await openLab(RSC_SECRET);
    expect(lab.state().delivered.clientFiles).toEqual(["components/sales-panel.tsx", "lib/sales.ts"]);
    await lab.run({ edit: RSC_SECRET.answer });
    expect(lab.state().delivered.clientFiles).toEqual(["components/sales-panel.tsx"]);
  });

  it("集計が失敗したときは、終わったと記録しない", async () => {
    lab = await openLab({ ...NEXT15_AFTER, files: applyFiles(NEXT15_AFTER.files, NEXT15_AFTER.answer) });
    const told = () => lab?.state().log.filter(({ kind }) => kind === "console").map(({ text }) => text);
    await lab.run({ go: "/report" });
    expect(told()).toEqual(["集計を送り始めました", "集計が終わりました"]);
    for (const step of NEXT15_AFTER.missions[2].steps) await lab.run(step);
    expect(told()?.slice(2)).toEqual(["集計を送り始めました", "集計に失敗しました"]);
  });

  it("期限の切れた画面を1回見ただけでは、回数が増えるのを見たことにならない", async () => {
    lab = await openLab({ ...NEXT16_CACHE_COMPONENTS, files: applyFiles(NEXT16_CACHE_COMPONENTS.files, NEXT16_CACHE_COMPONENTS.answer) });
    const count = () => Number(/取りに行った回数: (\d+)/.exec(lab?.state().text ?? "")?.[1]);
    const before = count();
    await lab.run({ clock: 3600 });
    await lab.run({ reload: true });
    expect(count()).toBe(before);
    expect([...lab.achieved()]).not.toContain("hour");
    await lab.run({ reload: true });
    expect(count()).toBe(before + 1);
    expect([...lab.achieved()]).toContain("hour");
  });
});

describe("文のとおりに操作する前は、達成にしない", () => {
  /** 操作をひとつずつ行い、そのたびに達成しているミッションの名前を並べる */
  const doneAfter = async (sample: NextSample, steps: Step[]): Promise<string[]> => {
    lab = await openLab(sample);
    const seen: string[] = [];
    for (const step of steps) {
      await lab.run(step);
      seen.push([...lab.achieved()].sort().join(" "));
    }
    return seen;
  };
  const DIRECT = "1円にして直接送る";
  const BOOKS_API = ERROR_RETRY.apis?.[0].url ?? "";

  it("直す前のコードで2つのボタンを押しても、値段を確かめたことにしない", async () => {
    expect(await doneAfter(ACTION_TRUST, [{ click: "1500円で買う" }, { click: DIRECT }, { click: DIRECT }])).toEqual([
      "form",
      "form tampered",
      "form tampered",
    ]);
  });

  it("1円の注文が残っていても、直してから送れば、値段を確かめたことになる", async () => {
    expect(await doneAfter(ACTION_TRUST, [{ click: DIRECT }, { edit: ACTION_TRUST.answer }, { click: DIRECT }])).toEqual([
      "tampered",
      "tampered",
      "checked tampered",
    ]);
    expect(lab?.state().text).toContain("注文: 1円 注文: 1800円");
  });

  it("空欄のまま送って返事を待つ間は、名前を書いて送ったことにしない", async () => {
    const files = applyFiles(ACTION_STATE.files, ACTION_STATE.answer);
    const path = "app/actions.ts";
    const slow = files[path].replace("  if (!name)", "  await new Promise((done) => setTimeout(done, 200));\n  if (!name)");
    expect(slow).not.toBe(files[path]);
    const sample = { ...ACTION_STATE, files: { ...files, [path]: slow } };
    expect(await doneAfter(sample, [{ click: "登録する" }, { fill: "お名前", value: "青木" }, { click: "登録する" }])).toEqual([
      "empty",
      "empty",
      "empty pending",
    ]);
  });

  it("loading.tsxを足しただけでは、リンクから開いたことにも、読み込み直したことにもしない", async () => {
    const steps: Step[] = [
      { click: "本の一覧" },
      { edit: LOADING_SKELETON.answer },
      { click: "トップ" },
      { click: "本の一覧" },
      { reload: true },
    ];
    expect(await doneAfter(LOADING_SKELETON, steps)).toEqual([
      "before",
      "before",
      "before",
      "after before",
      "after before document",
    ]);
  });

  it("失敗している間に「もう一度試す」を押しても、あとの読み込み直しを、取り直したことにしない", async () => {
    const steps: Step[] = [
      { api: BOOKS_API, fail: true },
      { click: "本の一覧" },
      { edit: ERROR_RETRY.answer },
      { click: "もう一度試す" },
      { api: BOOKS_API, fail: false },
      { reload: true },
    ];
    expect((await doneAfter(ERROR_RETRY, steps)).at(-1)).toBe("catch default");
  });

  it("3つめで「もう一度試す」を押していても、もう一度失敗させただけでは、描き直したことにしない", async () => {
    const retried = ERROR_RETRY.missions.slice(0, 3).flatMap(({ steps }) => steps);
    const steps: Step[] = [
      ...retried,
      { api: BOOKS_API, fail: true },
      { reload: true },
      { api: BOOKS_API, fail: false },
      { click: "描き直す" },
      { click: "もう一度試す" },
    ];
    expect((await doneAfter(ERROR_RETRY, steps)).slice(retried.length)).toEqual([
      "catch default retry",
      "catch default retry",
      "catch default retry",
      "catch default reset retry",
      "catch default reset retry",
    ]);
    // 描き直してもエラーのまま。取り直すと、本の一覧に戻る
    expect(lab?.state().text).toContain("夜の動物園");
  });

  it("\"use client\"を消して組み立てられなくなっただけでは、サーバーで動くようにしたことにしない", async () => {
    const path = "components/panel.tsx";
    const code = CLIENT_CHILDREN.files[path].replace('"use client";', "");
    expect(await doneAfter(CLIENT_CHILDREN, [{ edit: { [path]: code } }, { reload: true }])).toEqual(["", ""]);
    lab?.close();
    const sales = "components/sales-panel.tsx";
    const plain = RSC_SECRET.files[sales].replace('"use client";', "");
    expect(await doneAfter(RSC_SECRET, [{ edit: { [sales]: plain } }, { reload: true }])).toEqual(["", ""]);
  });

  it("サーバーで動くようにしても、画面に出さなければ、出したことにしない", async () => {
    const page = CLIENT_CHILDREN.answer["app/page.tsx"];
    const panel = CLIENT_CHILDREN.answer["components/panel.tsx"].replace("&& children", "&& null");
    expect(await doneAfter(CLIENT_CHILDREN, [{ edit: { "app/page.tsx": page, "components/panel.tsx": panel } }])).toEqual([""]);
  });

  it("先にrevalidatePathを試していても、書かずに足して読み込み直せば、古い画面を見たことになる", async () => {
    const [stale, fresh] = ACTION_TODO.missions;
    const steps = [...fresh.steps, ...stale.steps];
    expect((await doneAfter(ACTION_TODO, steps)).slice(fresh.steps.length - 1)).toEqual(["fresh", "fresh", "fresh", "fresh", "fresh stale"]);
  });

  it("Suspenseを、React.Suspenseや別の名前で書いても、囲みを分けたことになる", async () => {
    const path = "app/page.tsx";
    const code = FETCH_STREAM.answer[path];
    const line = 'import { Suspense } from "react";';
    expect(code).toContain(line);
    const wrap = (from: string, name: string) => code.replace(line, from).replaceAll("<Suspense", `<${name}`).replaceAll("</Suspense", `</${name}`);
    for (const written of [wrap('import * as React from "react";', "React.Suspense"), wrap('import { Suspense as Wait } from "react";', "Wait")]) {
      lab?.close();
      expect((await doneAfter(FETCH_STREAM, [{ edit: { [path]: written } }]))[0]).toContain("apart");
    }
  });

  it("切り出す前のボタンを押していても、切り出したボタンを押すまでは達成にしない", async () => {
    const steps: Step[] = [{ click: "カートに入れる" }, { edit: CLIENT_BUTTON.answer }, { click: "カートに入れる（0）" }];
    expect(await doneAfter(CLIENT_BUTTON, steps)).toEqual(["", "", "split"]);
  });

  it("切り出したボタンのかっこを半角で書いても、押せば達成になる", async () => {
    const path = "components/cart-button.tsx";
    const answer = applyFiles(CLIENT_BUTTON.files, CLIENT_BUTTON.answer);
    const files = { ...answer, [path]: answer[path].replace("（{count}）", " ({count})") };
    expect(await doneAfter({ ...CLIENT_BUTTON, files }, [{ click: "カートに入れる (0)" }])).toEqual(["split"]);
  });

  it("先に2冊とも開いていても、題を直したあとでもう1冊を開くまでは、開き比べたことにしない", async () => {
    const path = "app/books/[slug]/page.tsx";
    const steps: Step[] = [
      { click: "夜の動物園" },
      { click: "焚き火" },
      { edit: { [path]: META_CARD.answer[path] } },
      { click: "夜の動物園" },
    ];
    expect(await doneAfter(META_CARD, steps)).toEqual(["", "", "", "dynamic"]);
  });
});

describe("答えのコードを、ほかの場面で動かす", () => {
  const ROUTE = "app/api/contact/route.ts";

  it.each([
    ["errorsの無い500", 'export async function POST() {\n  return Response.json({ error: "サーバーエラーが発生しました" }, { status: 500 });\n}\n'],
    ["例外（本文が空の500）", 'export async function POST() {\n  throw new Error("保存できません");\n}\n'],
  ])("お問い合わせのフォームは、%sでも、画面を残して送り直せる", async (_, code) => {
    lab = await openLab({ ...ROUTE_CONTACT, files: { ...applyFiles(ROUTE_CONTACT.files, ROUTE_CONTACT.answer), [ROUTE]: code } });
    await lab.run({ click: "送る" });
    expect(lab.state().text).toBe("メール 内容 送る 送れませんでした");
    expect(lab.document().querySelector("button")?.disabled).toBe(false);
  });

  it.each(["/_next/static/chunks/main.js", "/_next/image", "/favicon.ico"])("開いた回数を数えるproxyは、%sでは動かない", async (url) => {
    lab = await openLab({ ...PROXY_HEADER, files: applyFiles(PROXY_HEADER.files, PROXY_HEADER.answer) });
    expect(lab.state().cookies.visits).toBe("1");
    await lab.run({ go: url });
    expect(lab.state().cookies.visits).toBe("1");
    await lab.run({ go: "/map" });
    expect(lab.state().text).toContain("開いた回数: 2");
  });
});
/** 見本のAPIの待ち時間を、そのままの長さで待つ。ビルドと操作の回数だけ重なるので、既定の5秒より長く取る */
const ANSWER_TIMEOUT = 20_000;

describe("見本を動かす", () => {
  it.each(samples.map((sample) => [sample.id, sample] as const))("%s: はじめは、どのミッションも達成していない", async (_, sample) => {
    lab = await openLab(sample);
    expect([...lab.achieved()]).toEqual([]);
  });

  it.each(samples.map((sample) => [sample.id, sample] as const))("%s: 答えのコードで、すべてのミッションを達成できる", async (_, sample) => {
    const files = applyFiles(sample.files, sample.answer);
    lab = await openLab({ ...sample, files });
    expect(errorsOf(lab)).toEqual([]);
    for (const { id, steps } of sample.missions) {
      for (const step of steps) await lab.run(step);
      expect([...lab.achieved()], `${id}: ${lab.state().url} ${lab.state().text}`).toContain(id);
    }
  }, ANSWER_TIMEOUT);
});

describe("答えと違う、正しい書き方", () => {
  const NAV = "components/nav.tsx";
  const FIRST = "const isActive = pathname === href;";

  it.each([
    'const isActive = href === "/" ? pathname === "/" : pathname.includes(href);',
    'const isActive = href === `/${pathname.split("/")[1]}`;',
    'const isActive = pathname === href || pathname.indexOf(`${href}/`) === 0;',
  ])("記事でも「ブログ」に印を付ける: %s", async (code) => {
    lab = await openLab(LAYOUT_ACTIVE);
    expect(LAYOUT_ACTIVE.files[NAV]).toContain(FIRST);
    // はじめのコードのまま/aboutを開いても、達成にしない
    await lab.run({ go: "/about" });
    expect([...lab.achieved()]).toEqual([]);
    await lab.run({ edit: { [NAV]: LAYOUT_ACTIVE.files[NAV].replace(FIRST, code) } });
    await lab.run({ go: "/blog/spring" });
    await lab.run({ go: "/about" });
    expect(lab.achieved()).toEqual(new Set(["child", "home"]));
  });

  it.each([
    ["{label}\n", "<span>{label}</span>\n"],
    ['isActive ? "page" : undefined', 'pathname === href ? "page" : isActive ? "true" : undefined'],
  ])("リンクの文字を包んでも、親の印を\"true\"にしても達成になる: %s", async (from, to) => {
    lab = await openLab(LAYOUT_ACTIVE);
    const code = LAYOUT_ACTIVE.files[NAV];
    expect(code).toContain(from);
    await lab.run({ edit: { [NAV]: code.replace(from, to).replace(FIRST, 'const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);') } });
    await lab.run({ go: "/blog/spring" });
    await lab.run({ go: "/about" });
    expect(lab.achieved()).toEqual(new Set(["child", "home"]));
  });

  it.each(["<html lang='ja'>", '<html lang={"ja"}>', '<html className="page" lang="ja-JP">'])("言語を日本語にする: %s", async (tag) => {
    const path = "app/layout.tsx";
    lab = await openLab(SETUP_FIRST_PAGE);
    await lab.run({ edit: { [path]: SETUP_FIRST_PAGE.files[path].replace('<html lang="en">', tag) } });
    await lab.run({ go: "/" });
    expect([...lab.achieved()]).toContain("lang");
  });
});
