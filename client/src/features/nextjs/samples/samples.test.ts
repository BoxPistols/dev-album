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
import { LAYOUT_ACTIVE, LAYOUT_SHARED } from "./layout";
import { FETCH_CACHE, FETCH_STREAM } from "./data-fetching";
import { ERROR_RETRY, LOADING_SKELETON, NOT_FOUND_SCOPE } from "./loading-error";
import { NEXT15_AFTER, NEXT15_FETCH_CACHE } from "./next15";
import { NEXT16_CACHE_COMPONENTS } from "./next16";
import { META_CARD } from "./optimization";
import { PPR_APART, PPR_BOUNDARY, PPR_TIMING } from "./ppr";
import { PROXY_HEADER, PROXY_REWRITE } from "./proxy";
import { FINAL_REPAIR } from "./repair";
import { ROUTE_CONTACT, ROUTE_POST } from "./route-handlers";
import { ROUTING_SLUG } from "./routing";
import { RSC_SECRET } from "./rsc";
import { ACTION_STATE, ACTION_TODO, ACTION_TRUST } from "./server-actions";
import { CSS_MODULES_SCOPE, TAILWIND_THEME } from "./styling";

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

  it("失敗が続いている間に「描き直す」を押しても、サーバーに聞きに行かないことを見たことにしない", async () => {
    const steps: Step[] = [
      { api: BOOKS_API, fail: true },
      { edit: ERROR_RETRY.answer },
      { go: "/books" },
      { click: "描き直す" },
      { api: BOOKS_API, fail: false },
      { click: "描き直す" },
    ];
    expect((await doneAfter(ERROR_RETRY, steps)).slice(2)).toEqual(["catch", "catch", "catch", "catch reset"]);
  });

  it("部品ではなく商品のページに\"use client\"を書いても、印を付ける所を直したことにしない", async () => {
    const path = "app/items/[slug]/page.tsx";
    const button = "components/add-button.tsx";
    const steps: Step[] = [
      write(path, `"use client";\n\n${FINAL_REPAIR.files[path]}`),
      { edit: { [path]: FINAL_REPAIR.files[path], [button]: FINAL_REPAIR.answer[button] } },
    ];
    expect(await doneAfter(FINAL_REPAIR, steps)).toEqual(["", "client"]);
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

  it("見出しを書き換えずに、読み込み直したり、ほかの所を変えたり、組み立てられなくしたりしても、書き換えたことにしない", async () => {
    const path = "app/page.tsx";
    const code = SETUP_FIRST_PAGE.files[path];
    expect(code).toContain("</h1>");
    const steps: Step[] = [
      { reload: true },
      { edit: { [path]: `${code}\n` } },
      { edit: { [path]: code.replace("</h1>", "") } },
      { reload: true },
    ];
    expect(await doneAfter(SETUP_FIRST_PAGE, steps)).toEqual(["", "", "", ""]);
  });

  it("コードを直さずに、リンクや戻るで画面を移っても、移る前の画面で達成にしない", async () => {
    expect(await doneAfter({ ...LAYOUT_ACTIVE, url: "/blog" }, [{ click: "春の記事を読む" }, { back: true }, { forward: true }])).toEqual([
      "",
      "",
      "",
    ]);
    lab?.close();
    expect(await doneAfter({ ...META_CARD, url: "/books/zoo" }, [{ go: "/books/zoo" }, { go: "/" }])).toEqual(["", ""]);
  });

  it("どちらの商品を選んでも、直してからボタンを押せば達成になる。直す前に押した分は数えない", async () => {
    const { answer } = FINAL_REPAIR;
    const button = { "components/add-button.tsx": answer["components/add-button.tsx"] };
    const steps: Step[] = [
      { edit: button },
      { click: "青いカップ" },
      { click: "カートに入れる（0）" },
      { edit: { ...button, "app/items/[slug]/page.tsx": answer["app/items/[slug]/page.tsx"] } },
      { click: "カートに入れる（0）" },
    ];
    expect(await doneAfter(FINAL_REPAIR, steps)).toEqual(["client", "client", "client", "client", "client params"]);
  });

  it("CSSを組み立てられないときや、色が書きかけのときは、色を変えたことにしない", async () => {
    const path = "app/globals.css";
    const css = (color: string) => TAILWIND_THEME.files[path].replace("#0f766e", color);
    const steps: Step[] = [{ edit: { [path]: css("#9d174d").replace("}", "") } }, { edit: { [path]: css("#0f766") } }, { edit: { [path]: css("rebeccapurple") } }];
    expect(await doneAfter(TAILWIND_THEME, steps)).toEqual(["", "", "theme"]);
  });

  it("色の#を付け忘れたときと、1列のままのときは、見た目を変えたことにしない", async () => {
    const css = TAILWIND_THEME.files["app/globals.css"].replace("#0f766e", "9d174d");
    const columns = (name: string) => write(PAGE, TAILWIND_THEME.files[PAGE].replace("mt-4 grid", `mt-4 grid grid-cols-${name}`));
    const steps = [write("app/globals.css", css), columns("1"), columns("[1fr]"), columns("[minmax(0,1fr)]"), columns("[repeat(1,1fr)]"), columns("[repeat(01,1fr)]"), columns("[1fr_2fr]")];
    expect(await doneAfter(TAILWIND_THEME, steps)).toEqual(["", "", "", "", "", "", "grid"]);
  });

  it("無いURLやエラーの画面を見ただけでは、見出しや題を書き換えたことにしない", async () => {
    const page = SETUP_FIRST_PAGE.files[PAGE].replace(/To get started[^<]*/, "{siteName}\n");
    expect(page).toContain("{siteName}");
    expect(await doneAfter(SETUP_FIRST_PAGE, [{ go: "/none" }, write(PAGE, page), { go: "/" }])).toEqual(["", "", ""]);
    expect(lab?.state().status).toBe(500);
  });

  it("404の画面がエラーで止まったときや、既定の文のままのときは、自分の文に替えたことにしない", async () => {
    const files = applyFiles(ROUTING_SLUG.files, { ...ROUTING_SLUG.answer, "app/not-found.tsx": null });
    const custom = (body: string) => write("app/not-found.tsx", `export default function NotFound() { return ${body}; }`);
    const steps = [{ go: "/blog/nothing" }, custom('<Link href="/">戻る</Link>'), custom("<h1>This page could not be found.</h1>"), custom("<h1>無い記事です</h1>")];
    expect(await doneAfter({ ...ROUTING_SLUG, files }, steps)).toEqual(["not-found", "not-found", "not-found", "not-found own-page"]);
  });

  it.each([
    ["在庫", FETCH_CACHE, "keep"],
    ["番号", NEXT15_FETCH_CACHE, "force-cache"],
  ])("残した返事を使う書き方に変えただけでは、数が止まったのを見たことにしない（%s）", async (_, sample, id) => {
    const call = (options: string) => sample.files[PAGE].replace(/fetch\(("[^"]+")[^)]*\)/, `fetch($1, ${options})`);
    const forced = call('{ cache: "force-cache" }');
    const steps = [write(PAGE, call("{ next: { revalidate: 60 } }")), { reload: true } as const, write(PAGE, forced.replace("</h1>", "")), write(PAGE, forced), { reload: true } as const];
    const seen = (await doneAfter(sample, steps)).map((ids) => ids.split(" ").includes(id));
    expect(seen).toEqual([false, false, false, false, true]);
  });

  it("loading.tsxを足して開いたあとに消しただけでは、無いときの待ち方を見たことにしない", async () => {
    const [path] = Object.keys(LOADING_SKELETON.answer);
    const steps: Step[] = [{ edit: LOADING_SKELETON.answer }, { click: "本の一覧" }, { edit: { [path]: null } }, { click: "トップ" }, { click: "本の一覧" }];
    expect(await doneAfter(LOADING_SKELETON, steps)).toEqual(["", "after", "after", "after", "after before"]);
  });

  it("近い方のnot-found.tsxがエラーで止まったときは、その画面が出たことにしない", async () => {
    const path = "app/blog/not-found.tsx";
    const files = applyFiles(NOT_FOUND_SCOPE.files, NOT_FOUND_SCOPE.answer);
    const wrong = { ...files, [path]: files[path].replace('import Link from "next/link";', "") };
    expect(wrong[path]).not.toBe(files[path]);
    const steps: Step[] = [{ click: "消した記事" }, { reload: true }, write(path, files[path])];
    expect(await doneAfter({ ...NOT_FOUND_SCOPE, files: wrong }, steps)).toEqual(["", "", "near"]);
  });

  it.each(["// あとでnotFound()を呼ぶ\n  if (!title) return <h1>{title}</h1>;", "if (title) notFound();"])("記事のファイルに%sと書いて、空の画面が出ても、近い方の画面が出たことにしない", async (line) => {
    const path = "app/blog/[slug]/page.tsx";
    const page = NOT_FOUND_SCOPE.files[path].replace("if (!title) return <h1>{title}</h1>;", line);
    const files = { ...applyFiles(NOT_FOUND_SCOPE.files, NOT_FOUND_SCOPE.answer), [path]: page };
    expect(page).toContain(line);
    expect(await doneAfter({ ...NOT_FOUND_SCOPE, files }, [{ click: "消した記事" }, { reload: true }])).toEqual(["", ""]);
  });

  it("店の名前を囲んだり、比べ方の;を消したりしただけでは、変えたことにしない", async () => {
    const layout = LAYOUT_SHARED.files["app/layout.tsx"].replace("<p>まちの本屋</p>", "<p><span>まちの</span>本屋</p>");
    expect(await doneAfter(LAYOUT_SHARED, [write("app/layout.tsx", layout), { go: "/about" }])).toEqual(["", ""]);
    expect(lab?.state().html).toContain("<span>まちの</span>本屋");
    lab?.close();
    const nav = (written: string) => write("components/nav.tsx", LAYOUT_ACTIVE.files["components/nav.tsx"].replace("pathname === href;", written));
    const same = ["(pathname === href)", "false || pathname === href;", "href === pathname;", "pathname === href; // startsWithを使う？ pathname"].map(nav);
    expect(await doneAfter(LAYOUT_ACTIVE, [{ go: "/about" }, ...same])).toEqual(["", "", "", "", ""]);
  });

  it.each([
    ["consoleに出す", "const pathname = usePathname();", "$&\n  console.log(pathname);"],
    ["ほかの値も混ぜてconsoleに出す", "const pathname = usePathname();", '$&\n  console.log("いまのURL:", pathname, links.map(({ href }) => pathname.startsWith(href)));'],
    ["useEffectの中でconsoleに出す", "const pathname = usePathname();", "$&\n  React.useEffect(() => {\n    console.info(pathname);\n  }, [pathname]);"],
    ["画面に出す", "<nav>", "$&\n      <small>いま: {pathname}</small>"],
  ])("pathnameの値を%sだけでは、印の比べ方を変えたことにしない", async (_, from, to) => {
    const path = "components/nav.tsx";
    const nav = LAYOUT_ACTIVE.files[path].replace('import Link from "next/link";', 'import * as React from "react";\n$&').replace(from, to);
    expect(nav.match(/pathname/g)?.length).toBeGreaterThan(2);
    expect(await doneAfter(LAYOUT_ACTIVE, [write(path, nav), { go: "/about" }])).toEqual(["", ""]);
    expect(errorsOf(lab as Lab)).toEqual([]);
    lab?.close();
    // 同じ行が残っていても、比べ方を変えれば達成になる
    const fixed = nav.replace("pathname === href;", 'href === "/" ? pathname === "/" : pathname.startsWith(href);');
    expect(await doneAfter(LAYOUT_ACTIVE, [write(path, fixed), { go: "/about" }])).toEqual(["child", "child home"]);
  });

  it("空の感想を送っただけでは、書いた感想が一覧に入ったことにしない", async () => {
    const steps: Step[] = [{ click: "POST" }, { click: "GET" }, { fill: "感想", value: "眠る前に読みました" }, { click: "POST" }, { click: "GET" }];
    expect(await doneAfter(ROUTE_POST, steps)).toEqual(["", "", "", "", "created"]);
  });

  it("移された先を直接開いただけでは、古いURLから移ったことにしない", async () => {
    expect(await doneAfter(PROXY_REWRITE, [{ go: "/news" }, { go: "/" }, { click: "古いURL" }])).toEqual(["", "", "redirect"]);
  });

  it(".moduleを付け忘れただけでは、クラスの名前を書き間違えたことにしない", async () => {
    const path = "components/notice.tsx";
    const code = CSS_MODULES_SCOPE.answer[path]?.replace("notice.module.css", "notice.css") ?? "";
    expect(await doneAfter(CSS_MODULES_SCOPE, [{ edit: { [path]: code } }])).toEqual([""]);
    expect(lab?.state().html).toContain("<h2>お知らせ");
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
    'const isActive = href === "/" ? pathname === "/" : pathname.substring(0, href.length) === href;',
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
    'const isActive = (href === "/blog" && slug !== undefined) || pathname === href;',
    'const isActive = href === "/blog" && slug !== undefined ? true : pathname === href;',
  ])("記事かどうかを、`useParams`で先に見る: %s", async (code) => {
    const nav = LAYOUT_ACTIVE.files[NAV].replace("{ usePathname }", "{ useParams, usePathname }")
      .replace("const pathname = usePathname();", "$&\n  const { slug } = useParams();")
      .replace(FIRST, code);
    lab = await openLab(LAYOUT_ACTIVE);
    await lab.run({ edit: { [NAV]: nav } });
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

describe("自分で決めた文や書き方でも、達成になる", () => {
  /** 見本のファイルを書き換えながら操作し、達成したミッションを並べる */
  const doneWith = async (sample: NextSample, steps: Step[]) => {
    lab = await openLab(sample);
    for (const step of steps) await lab.run(step);
    return [...lab.achieved()].sort().join(" ");
  };

  it.each(["<span>みなと</span>の写真帖", '<a href="/">みなとの写真帖</a>', '{"みなとの写真帖"}'])("見出しの中を%sと書く", async (heading) => {
    const page = SETUP_FIRST_PAGE.files[PAGE].replace(/To get started[^<]*/, `${heading}\n`);
    expect(await doneWith(SETUP_FIRST_PAGE, [write(PAGE, page)])).toBe("heading");
  });

  it("待つ画面の文", async () => {
    const [path] = Object.keys(LOADING_SKELETON.answer);
    const steps: Step[] = [write(path, "export default function Loading() { return <p>読み込み中です…</p>; }"), { click: "本の一覧" }, { reload: true }];
    expect(await doneWith(LOADING_SKELETON, steps)).toBe("after document");
  });

  it("失敗したときの画面の文", async () => {
    const [[path, code]] = Object.entries(ERROR_RETRY.answer);
    const [, ...rest] = ERROR_RETRY.missions.flatMap(({ steps }) => steps);
    const steps = [write(path, code?.replace("本の一覧を出せませんでした", "いまは見られません") ?? ""), ...rest.filter((step) => !("edit" in step))];
    expect(await doneWith(ERROR_RETRY, steps)).toBe("catch reset retry");
  });

  it("記事が無いときの画面の文", async () => {
    const path = "app/blog/not-found.tsx";
    const files = applyFiles(NOT_FOUND_SCOPE.files, { ...NOT_FOUND_SCOPE.answer, [path]: "export default function None() { return <p>記事は消しました</p>; }" });
    expect(await doneWith({ ...NOT_FOUND_SCOPE, files }, [{ click: "消した記事" }])).toBe("near");
    // notFound()を呼ぶ前は、足しただけでは出ない
    lab?.close();
    const added = write(path, "export default function None() { return <p>記事は消しました</p>; }");
    expect(await doneWith(NOT_FOUND_SCOPE, [added, { click: "消した記事" }, { reload: true }])).toBe("");
  });

  it("記事が無いときの画面に、もう一方の画面と似た文を書く", async () => {
    const path = "app/blog/not-found.tsx";
    const files = applyFiles(NOT_FOUND_SCOPE.files, { ...NOT_FOUND_SCOPE.answer, [path]: "export default function None() { return <h1>この記事のページが見つかりませんでした</h1>; }" });
    expect(await doneWith({ ...NOT_FOUND_SCOPE, files }, [{ click: "消した記事" }])).toContain("near");
  });

  it("失敗したときの画面を、別のファイルから出し直す", async () => {
    const [[path, code = ""]] = Object.entries(ERROR_RETRY.answer);
    const [, ...rest] = ERROR_RETRY.missions.flatMap(({ steps }) => steps);
    const edit = { "components/oops.tsx": code, [path]: '"use client";\nexport { default } from "@/components/oops";' };
    expect(await doneWith(ERROR_RETRY, [{ edit }, ...rest.filter((step) => !("edit" in step))])).toBe("catch reset retry");
  });

  it.each([
    ["`isActive`の行を残し、親の印を別に決める", `aria-current={isActive ? "page" : href !== "/" && pathname.startsWith(href) ? "true" : undefined}`],
    ["`isActive`を使わずに書く", `aria-current={pathname === href || (href !== "/" && pathname.startsWith(href)) ? "page" : undefined}`],
  ])("記事を開いたときの印で、%s", async (_, written) => {
    const path = "components/nav.tsx";
    const nav = LAYOUT_ACTIVE.files[path].replace('aria-current={isActive ? "page" : undefined}', written);
    expect(nav).toContain(written);
    expect(await doneWith(LAYOUT_ACTIVE, [write(path, nav), { go: "/about" }])).toBe("child home");
  });

  it("footerに、元の店の名前を書く", async () => {
    const path = "app/layout.tsx";
    const layout = (LAYOUT_SHARED.answer[path] ?? "").replace("水曜日はお休みです", "© まちの本屋");
    expect(await doneWith(LAYOUT_SHARED, [write(path, layout), { go: "/about" }])).toBe("footer header");
  });

  it.each(["#9d174d", "#9d174d /* ブランド色 */;", "/* 赤 */ #9d174d;", "rgb(\n  157\n  23\n  77\n);", "oklch(0.45 0.18 0);", "color-mix(\n  in oklab,\n  #9d174d 80%,\n  white\n);"])("テーマの色を%sと書く", async (color) => {
    const path = "app/globals.css";
    expect(await doneWith(TAILWIND_THEME, [write(path, TAILWIND_THEME.files[path].replace("#0f766e;", color))])).toBe("theme");
  });

  it("元のテーマの色をコメントで残し、下に新しい色を書く", async () => {
    const path = "app/globals.css";
    const css = TAILWIND_THEME.files[path].replace("--color-brand: #0f766e;", "/* --color-brand: #0f766e; */\n  --color-brand : #9d174d;");
    expect(css).toContain("--color-brand :");
    expect(await doneWith(TAILWIND_THEME, [write(path, css)])).toBe("theme");
  });

  it("待つ画面の部品にkeyを付け忘れても、注意が出るだけなので、待つ画面を足したことになる", async () => {
    const [path] = Object.keys(LOADING_SKELETON.answer);
    const code = "export default function Loading() { return <ul>{[1, 2].map(() => <li>…</li>)}</ul>; }";
    expect(await doneWith(LOADING_SKELETON, [write(path, code), { click: "本の一覧" }])).toBe("after");
    expect(lab?.state().problems.map(({ code: kind }) => kind)).toEqual(["missing-key"]);
  });
});

describe("Suspenseの境界の判定は、画面に出る順番と合う", () => {
  const PAGE = "app/page.tsx";
  const wrap = (body: string, wait = "<p>待っています…</p>") => `<Suspense fallback={${wait}}>${body}</Suspense>`;
  /** 決めた時間だけ待ってから出る部品 */
  const LATER = (name: string, body: string, ms: number) =>
    `\nasync function ${name}() {\n  await new Promise((done) => setTimeout(done, ${ms}));\n  return ${body};\n}\n`;
  /** はじめのコードの部品を、渡した形に置き換えて動かす */
  const run = async (sample: NextSample, code: string, steps: Step[] = []) => {
    lab?.close();
    lab = await openLab(sample);
    await lab.run({ edit: { [PAGE]: code } });
    for (const step of steps) await lab.run(step);
    return [...lab.achieved()].sort().join(" ");
  };

  describe("届く順番の見本", () => {
    const code = `import { Suspense } from "react";\n${FETCH_STREAM.files[PAGE]}`;
    const both = /<Reviews \/>\s*<Related \/>/;

    it.each([
      ["題ごと囲む", code.replace("<main>", "<Suspense fallback={<p>待っています…</p>}><main>").replace("</main>", "</main></Suspense>"), ""],
      ["遅い方だけを囲む", code.replace("<Reviews />", wrap("<Reviews />")), ""],
      ["1つで囲む", code.replace(both, wrap("<Reviews /><Related />")), "wrap"],
      ["1つで囲んだ中で、早い方だけをもう1度囲む", code.replace(both, wrap(`<Reviews />${wrap("<Related />")}`)), "wrap"],
      ["外側に早い方、内側に遅い方", code.replace(both, wrap(`<Related />${wrap("<Reviews />")}`)), "apart wrap"],
      [
        "1つで囲んだまま、関係の無い物を別に囲む",
        `${code.replace(both, wrap("<Reviews /><Related />")).replace("<p>1500円</p>", wrap("<Price />"))}${LATER("Price", "<p>1500円</p>", 80)}`,
        "wrap",
      ],
      [
        "全体を囲んだ中で、別々に囲む",
        `${code.replace("BookPage() {", "Book() {\n  await new Promise((done) => setTimeout(done, 20));").replace("export default function", "async function").replace(both, wrap("<Reviews />") + wrap("<Related />"))}
export default function BookPage() { return ${wrap("<Book />")}; }`,
        "apart",
      ],
    ])("%s", async (_, written, expected) => {
      expect(written).not.toBe(code);
      expect(await run(FETCH_STREAM, written)).toBe(expected);
    });
  });

  it.each([
    ["表の行", "<table><tbody>", "</tbody></table>", ["<tr><td>", "</td></tr>"], 0],
    ["SVGの文字", "<svg>", "</svg>", ["<text>", "</text>"], 0],
    ["10個を超える境界の後", "<>", "</>", ["<p>", "</p>"], 12],
  ])("%sで、1つで囲んだ物を、分けたことにしない", async (_, open, close, [start, end], count) => {
    const files = Object.fromEntries(
      Object.entries(FETCH_STREAM.files).map(([path, text]) => [path, path.startsWith("components/") ? text.replace("<p>", start).replace("</p>", end) : text]),
    );
    const others = wrap("<Other />", `${start}…${end}`).repeat(count);
    const group = (children: string) => others + open + children + close;
    const code = `import { Suspense } from "react";\n${FETCH_STREAM.files[PAGE]}${LATER("Other", `${start}別の本${end}`, 20)}`;
    const page = (children: string) => code.replace(/<Reviews \/>\s*<Related \/>/, group(children));
    const fallback = `${start}…${end}`;
    expect(await run({ ...FETCH_STREAM, files }, page(wrap("<Reviews /><Related />", fallback)))).toBe("wrap");
    expect(await run({ ...FETCH_STREAM, files }, page(wrap("<Reviews />", fallback) + wrap("<Related />", fallback)))).toBe("apart wrap");
  });

  it("届いた題の一部を強調しても、囲みを分けたことになる", async () => {
    const path = "components/related.tsx";
    const related = FETCH_STREAM.files[path].replace("{book.title}", "<strong>{book.title.slice(0, 3)}</strong>{book.title.slice(3)}");
    expect(related).toContain("<strong>");
    expect(await run({ ...FETCH_STREAM, files: { ...FETCH_STREAM.files, [path]: related } }, FETCH_STREAM.answer[PAGE] ?? "")).toBe("apart wrap");
  });

  describe("境界を2つに分ける見本", () => {
    const code = PPR_APART.files[PAGE];
    const ORDERS_API = PPR_APART.apis?.find(({ url }) => url.endsWith("/orders"))?.url ?? "";
    const slower: Step[] = [{ api: ORDERS_API, delay: 3000 }, { reload: true }];

    it("早い方だけを内側でもう1度囲んでも、同時に出るので、分けたことにしない", async () => {
      const written = code.replace("<Orders />", wrap("<Orders />"));
      expect(await run(PPR_APART, written, [{ build: true }, { go: "/" }])).toBe("");
    });

    it("見出しを境界の外に書き、値だけを別々に囲んでも、分けたことになる", async () => {
      const written = code
        .replace(/<Suspense[\s\S]*<\/Suspense>/, `<p>売上: ${wrap("<Sales />", '"…"')}</p><p>最新の注文: ${wrap("<Orders />", '"…"')}</p>`)
        .replace("<p>売上: {total}円</p>", '<b>{total.toLocaleString("ja-JP")}円</b>')
        .replace("<p>最新の注文: {latest}</p>", "<b>{latest}</b>");
      expect(await run(PPR_APART, written, [{ build: true }, { go: "/" }])).toBe("apart");
      expect(lab?.state().text).toContain("売上: 48,200円");
    });

    it.each([
      ["両方", "売上: 集計しています…", "最新の注文: 調べています…"],
      ["売上だけ", "売上: 集計しています…", "待っています…"],
    ])("fallbackに見出しと同じ文字を書いても、中身が届いた順で判定する（%s）", async (_, sales, orders) => {
      const start = PPR_APART.answer[PAGE] ?? "";
      const written = start.replace("売上を集計しています…", sales).replace("注文を調べています…", orders);
      expect(written).not.toBe(start);
      expect(await run(PPR_APART, written, [{ build: true }, { go: "/" }])).toBe("apart");
      for (const step of slower) await lab?.run(step);
      expect([...(lab?.achieved() ?? [])].sort()).toEqual(["apart", "slower"]);
    });
  });

  describe("殻を広げる見本", () => {
    const answer = PPR_BOUNDARY.answer[PAGE] ?? "";

    it("在庫の数を強調しても、殻に入れたことになる", async () => {
      const written = answer.replace("{count}", "<strong>{count}</strong>").replace("async function Stock() {", 'async function Stock() {\n  "use cache";');
      expect(await run(PPR_BOUNDARY, written, [{ build: true }, { go: "/" }])).toBe("cached");
    });

    const stock = "<p>在庫: あと{count}個</p>";

    it.each([
      ["fallbackに同じ文字を書く", answer.replace("在庫を調べています…", "在庫: あと…個"), "narrow"],
      ["境界を動かさず、fallbackに見出しの文字を書く", PPR_BOUNDARY.files[PAGE].replace("読み込み中…", "土鍋を調べています…"), ""],
      [
        "境界を動かさず、fallbackに見出しと説明を写す",
        PPR_BOUNDARY.files[PAGE].replace(/fallback=\{.*?\}>/, "fallback={<main><h1>土鍋</h1><p>ごはんが3合炊けます。</p><p>在庫を調べています…</p></main>}>"),
        "",
      ],
      [
        "数だけを後から出す",
        answer.replace(/<Suspense[\s\S]*<\/Suspense>/, `<p>在庫: あと${wrap("<Stock />", '"…"')}個</p>`).replace(stock, "count"),
        "narrow",
      ],
      [
        "見出しごと囲む",
        answer
          .replace(/<Suspense[^\n]*\n/, "")
          .replace(/\s*<\/Suspense>/, "")
          .replace("<main>", "<Suspense fallback={<p>待っています…</p>}><main>")
          .replace("</main>", "</main></Suspense>"),
        "",
      ],
    ])("%s", async (_, written, expected) => {
      expect(written).not.toBe(answer);
      expect(await run(PPR_BOUNDARY, written, [{ build: true }, { go: "/" }])).toBe(expected);
      expect(lab?.state().text).toContain("土鍋");
      expect(lab?.state().text).toMatch(/在庫: あと\d+個/);
    });
  });
});
