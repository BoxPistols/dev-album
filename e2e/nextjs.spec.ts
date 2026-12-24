import { expect, test, type FrameLocator, type Locator, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { clockLabel } from "../client/src/features/nextjs/core/controls";
import type { NextSample, Step } from "../client/src/features/nextjs/core/types";
import { ENV_PUBLIC } from "../client/src/features/nextjs/samples/deploy";
import { FIRST_BUILD, FIRST_EDIT, SETUP_FIRST_PAGE } from "../client/src/features/nextjs/samples/first";
import { LAYOUT_ACTIVE, LAYOUT_SHARED, LAYOUT_TEMPLATE } from "../client/src/features/nextjs/samples/layout";
import { FINAL_REPAIR } from "../client/src/features/nextjs/samples/repair";
import { NEXT15_AFTER, NEXT15_ASYNC_PARAMS, NEXT15_AUTH, NEXT15_FETCH_CACHE } from "../client/src/features/nextjs/samples/next15";
import { NEXT16_CACHE_COMPONENTS, NEXT16_PROXY } from "../client/src/features/nextjs/samples/next16";
import { PPR_APART, PPR_BOUNDARY } from "../client/src/features/nextjs/samples/ppr";
import { ROUTING_FOLDERS, ROUTING_HOOKS, ROUTING_LAYOUT, ROUTING_SLUG } from "../client/src/features/nextjs/samples/routing";
import { CSS_MODULES_SCOPE, LIBRARY_BOUNDARY, TAILWIND_THEME } from "../client/src/features/nextjs/samples/styling";
import { CLIENT_BUTTON, CLIENT_CHILDREN, CLIENT_PROPS } from "../client/src/features/nextjs/samples/client-components";
import { FETCH_CACHE, FETCH_PARALLEL, FETCH_STREAM } from "../client/src/features/nextjs/samples/data-fetching";
import { ERROR_RETRY, LOADING_SKELETON, NOT_FOUND_SCOPE } from "../client/src/features/nextjs/samples/loading-error";
import { IMAGE_HOST, IMAGE_SIZES, META_CARD } from "../client/src/features/nextjs/samples/optimization";
import { PROXY_GUARD, PROXY_HEADER, PROXY_REWRITE } from "../client/src/features/nextjs/samples/proxy";
import { ROUTE_CONTACT, ROUTE_GET, ROUTE_POST } from "../client/src/features/nextjs/samples/route-handlers";
import { RSC_FETCH, RSC_PLACE, RSC_SECRET } from "../client/src/features/nextjs/samples/rsc";
import { ACTION_STATE, ACTION_TODO, ACTION_TRUST } from "../client/src/features/nextjs/samples/server-actions";

// ============================================================
// Next.jsの模擬環境（features/nextjs）
// 見本の中身と判定はsamples.test.tsがjsdomで検査する。ここでは本物のブラウザで、
// 「答えを見る」を押して操作すると、画面の上のミッションに印が付くところまで見る。
// 見本をページに置いたら、PAGESに足す。
// ============================================================

// 1件ずつ自分のページを開くので、順番には頼らない。並べて走らせ、CIの組にも1件ずつ分けられるようにする
test.describe.configure({ mode: "parallel" });

const ROUTING = "/react/nextjs-basics/routing";
const OPTIMIZATION = "/react/nextjs-practice/optimization";

const PAGES: { path: string; samples: NextSample[] }[] = [
  { path: ROUTING, samples: [ROUTING_FOLDERS, ROUTING_SLUG, ROUTING_LAYOUT, ROUTING_HOOKS] },
  { path: "/react/nextjs-basics/what-is-nextjs", samples: [FIRST_EDIT, FIRST_BUILD] },
  { path: "/react/nextjs-basics/project-setup", samples: [SETUP_FIRST_PAGE] },
  { path: "/react/nextjs-basics/layout", samples: [LAYOUT_SHARED, LAYOUT_TEMPLATE, LAYOUT_ACTIVE] },
  { path: "/react/nextjs-css/tailwind-mui", samples: [TAILWIND_THEME, LIBRARY_BOUNDARY] },
  { path: "/react/nextjs-css/css-modules-sc", samples: [CSS_MODULES_SCOPE] },
  { path: "/react/deploy/vercel", samples: [ENV_PUBLIC] },
  { path: "/react/deploy/summary", samples: [FINAL_REPAIR] },
  { path: "/react/nextjs-server/rsc", samples: [RSC_PLACE, RSC_SECRET, RSC_FETCH] },
  { path: "/react/nextjs-server/client", samples: [CLIENT_BUTTON, CLIENT_CHILDREN, CLIENT_PROPS] },
  { path: "/react/nextjs-server/data-fetching", samples: [FETCH_PARALLEL, FETCH_CACHE, FETCH_STREAM] },
  { path: "/react/nextjs-server/loading-error", samples: [LOADING_SKELETON, ERROR_RETRY, NOT_FOUND_SCOPE] },
  { path: "/react/nextjs-practice/route-handlers", samples: [ROUTE_GET, ROUTE_POST, ROUTE_CONTACT] },
  { path: "/react/nextjs-practice/server-actions", samples: [ACTION_TODO, ACTION_STATE, ACTION_TRUST] },
  { path: "/react/nextjs-practice/middleware", samples: [PROXY_GUARD, PROXY_REWRITE, PROXY_HEADER] },
  { path: OPTIMIZATION, samples: [IMAGE_SIZES, IMAGE_HOST, META_CARD] },
  { path: "/react/nextjs-advanced/next15-features", samples: [NEXT15_ASYNC_PARAMS, NEXT15_FETCH_CACHE, NEXT15_AFTER, NEXT15_AUTH] },
  { path: "/react/nextjs-advanced/next16-features", samples: [NEXT16_PROXY, NEXT16_CACHE_COMPONENTS] },
  { path: "/react/nextjs-advanced/next15-ppr", samples: [PPR_BOUNDARY, PPR_APART] },
];

interface Lab {
  box: Locator;
  frame: FrameLocator;
}

async function openLab(page: Page, path: string, { title }: NextSample): Promise<Lab> {
  await page.goto(path);
  const box = page.locator("section").filter({ has: page.getByRole("heading", { name: title, exact: true }) }).last();
  await box.scrollIntoViewIfNeeded();
  await expect(box.getByRole("button", { name: "はじめから" })).toBeVisible({ timeout: 20_000 });
  return { box, frame: box.frameLocator('iframe[title^="画面"]') };
}

const editor = ({ box }: Lab) => box.getByRole("textbox", { name: /のコード$/ });

/** 編集欄で開く。無いファイルならfalseを返す */
async function openFile({ box }: Lab, path: string): Promise<boolean> {
  const parts = path.split("/");
  const files = box.getByRole("navigation", { name: "ファイル" }).getByRole("button", { name: new RegExp(`^${parts.at(-1)?.replace(/\W/g, "\\$&")}`) });
  // 同じ名前のファイルがあるので、編集欄の題が合うまで順に開く
  for (const button of await files.all()) {
    await button.click();
    if (await box.getByRole("textbox", { name: `${path}のコード` }).isVisible()) return true;
  }
  return false;
}

/** 見本に書いてある操作を、画面から行う */
async function perform(lab: Lab, step: Step, sample: NextSample): Promise<void> {
  const { box, frame } = lab;
  const page = box.page();
  if ("go" in step) {
    await box.getByLabel(/^URL/).fill(step.go);
    await box.getByRole("button", { name: "開く", exact: true }).click();
  } else if ("click" in step) await frame.locator("a, button, summary, label").filter({ hasText: step.click }).first().click();
  else if ("fill" in step) await frame.getByLabel(step.fill).fill(step.value);
  else if ("reload" in step) await box.getByRole("button", { name: "再読み込み" }).click();
  else if ("back" in step) await box.getByRole("button", { name: "前の画面へ戻る" }).click();
  else if ("forward" in step) await box.getByRole("button", { name: "次の画面へ進む" }).click();
  else if ("build" in step) await box.getByRole("button", { name: "ビルドする" }).click();
  else if ("clock" in step) await box.getByRole("button", { name: `${clockLabel(step.clock)}進める` }).click();
  else if ("api" in step) {
    const row = box.getByRole("group", { name: sample.apis?.find(({ url }) => url === step.api)?.label, exact: true });
    if (step.delay !== undefined) await row.getByLabel("返事まで").selectOption(String(step.delay));
    if (step.fail !== undefined) await row.getByLabel("失敗（500）を返す").setChecked(step.fail);
  } else if ("wait" in step) await page.waitForTimeout(step.wait);
  else
    for (const [path, code] of Object.entries(step.edit)) {
      if (!(await openFile(lab, path))) {
        await box.getByRole("button", { name: "ファイルを足す" }).click();
        await box.getByLabel(/^足すファイルの名前/).fill(path);
        await page.keyboard.press("Enter");
      }
      if (code === null) await box.getByRole("button", { name: "消す", exact: true }).click();
      else await editor(lab).fill(code);
    }
  // 手が止まってから動き、画面が落ち着くまで待つ
  await page.waitForTimeout(900);
}

for (const { path, samples } of PAGES)
  test.describe(`Next.jsの模擬環境: ${path}`, () => {
    for (const sample of samples)
      test(`${sample.title}: 答えのコードで、すべてのミッションに印が付く`, async ({ page }) => {
        test.slow();
        const lab = await openLab(page, path, sample);
        await expect(lab.box.getByRole("img", { name: "達成", exact: true })).toHaveCount(0);
        await lab.box.getByRole("button", { name: "答えを見る" }).click();
        await expect(lab.frame.locator("body")).not.toBeEmpty();
        await page.waitForTimeout(900);
        for (const [i, { steps }] of sample.missions.entries()) {
          for (const step of steps) await perform(lab, step, sample);
          await expect(lab.box.locator("ol").first().getByRole("listitem").nth(i).getByRole("img")).toHaveAccessibleName("達成");
        }
      });
  });

test("キーボードだけで、ファイルを足してURLを増やせる", async ({ page }) => {
  const { box, frame } = await openLab(page, ROUTING, ROUTING_FOLDERS);
  await expect(frame.getByRole("heading", { name: "まちの本屋" })).toBeVisible();
  await box.getByRole("button", { name: "ファイルを足す" }).focus();
  await page.keyboard.press("Enter");
  const name = box.getByLabel(/^足すファイルの名前/);
  await expect(name).toBeFocused();
  await page.keyboard.type("recruit/page.tsx");
  await expect(box.getByText("/recruitが、開けるURLになります")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(box.getByRole("textbox", { name: "app/recruit/page.tsxのコード" })).toHaveValue(/function RecruitPage/);
  await box.getByRole("button", { name: "/recruit", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(frame.getByRole("heading", { name: "recruitのページ" })).toBeVisible();
  // 編集欄からは、EscのあとのTabで抜けられる
  await box.getByRole("textbox", { name: "app/recruit/page.tsxのコード" }).focus();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Tab");
  await expect(box.getByRole("textbox", { name: "app/recruit/page.tsxのコード" })).not.toBeFocused();
});

test("わざと親のページを探すコードでも、枠の外へは届かない", async ({ page }) => {
  const seen: string[] = [];
  page.on("request", (request) => request.url().includes("/probe") && seen.push(request.url()));
  const lab = await openLab(page, ROUTING, ROUTING_FOLDERS);
  await editor(lab).fill(`"use client";
import { useEffect, useState } from "react";
export default function Home() {
  const [text, setText] = useState("");
  useEffect(() => {
    localStorage.setItem("a", "枠の中");
    try { new Function("return parent")().fetch("/probe"); setText("届いた"); }
    catch (error) { setText((error as Error).name + localStorage.getItem("a")); }
  }, []);
  return <h1>{text}</h1>;
}
`);
  await expect(lab.frame.getByRole("heading")).toHaveText("SecurityError枠の中");
  expect(seen).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem("a"))).toBeNull();
});

test("間違いは、ファイルと行番号・直し方・英語の原文で知らせ、直すと消える", async ({ page }) => {
  const lab = await openLab(page, ROUTING, ROUTING_FOLDERS);
  const { box, frame } = lab;
  await expect(frame.getByRole("heading", { name: "まちの本屋" })).toBeVisible();
  const before = await editor(lab).inputValue();
  await editor(lab).fill('export default function Home() {\n  return (\n    <button onClick={() => alert("a")}>押す</button>\n  );\n}\n');
  await expect(box.getByText("サーバーで動かしているときのエラー — app/page.tsxの3行目")).toBeVisible();
  await expect(box.locator("p[lang=en]")).toContainText("Event handlers cannot be passed to Client Component props");
  await editor(lab).fill("export default function Home() {\n  return <h1>題</h1\n}\n");
  await expect(box.getByText(/組み立てるときのエラー — app\/page.tsxの/)).toBeVisible();
  await editor(lab).fill(before);
  await expect(box.getByText("/ を開きました（200）")).toBeVisible();
});

test("終わらない処理は、止まるのを待つ間に直しても、直したコードの画面が開く", async ({ page }) => {
  const lab = await openLab(page, ROUTING, ROUTING_FOLDERS);
  const { box, frame } = lab;
  const heading = (name: string) => frame.getByRole("heading", { name });
  const code = (step: string, title: string) =>
    `export default function Home() {\n  let i = 0;\n  while (i < 3) {${step}}\n  return <h1>${title}</h1>;\n}\n`;
  await expect(heading("まちの本屋")).toBeVisible();
  await editor(lab).fill(code("", "止まる"));
  await page.waitForTimeout(2000);
  await editor(lab).fill(code(" i++; ", "直した"));
  await expect(heading("直した")).toBeVisible({ timeout: 10_000 });
  await expect(box.getByText("The server did not respond.")).toHaveCount(0);
  // 直さなければ、止めて知らせる
  await editor(lab).fill(code("", "止まる"));
  await expect(box.getByText("The server did not respond.")).toBeVisible({ timeout: 10_000 });
  await editor(lab).fill(code(" i++; ", "もう一度直した"));
  await expect(heading("もう一度直した")).toBeVisible();
});

test("Tailwindの}の閉じ忘れを、ファイルと行番号で知らせ、直すと消える", async ({ page }) => {
  const lab = await openLab(page, "/react/nextjs-css/tailwind-mui", TAILWIND_THEME);
  const { box, frame } = lab;
  await expect(frame.getByRole("heading", { name: "会員の種類" })).toBeVisible();
  await openFile(lab, "app/globals.css");
  const before = await editor(lab).inputValue();
  await editor(lab).fill(before.replace(/}\s*$/, ""));
  await expect(box.getByText("組み立てるときのエラー — app/globals.cssの3行目")).toBeVisible();
  await expect(box.locator("p[lang=en]")).toHaveText("Missing closing } at @theme");
  await editor(lab).fill(before);
  await expect(box.getByText("/ を開きました（200）")).toBeVisible();
});

test("'use client'の部品が読み込むファイルも届いた物に並び、直すと消える", async ({ page }) => {
  const { box } = await openLab(page, "/react/nextjs-server/rsc", RSC_SECRET);
  await expect(box.getByRole("tab", { name: "ブラウザに届いた物（2）" })).toHaveAttribute("aria-selected", "true");
  const files = box.getByRole("tabpanel").locator("section").first().getByRole("listitem");
  await expect(files).toHaveText([/^components\/sales-panel\.tsx/, /^lib\/sales\.ts/]);
  await box.getByRole("button", { name: "答えを見る" }).click();
  await expect(files).toHaveText([/^components\/sales-panel\.tsx/]);
});

test("はじめのコードから、force-cache、revalidateの順に書き換えて、期限の前後を見られる", async ({ page }) => {
  const lab = await openLab(page, "/react/nextjs-server/data-fetching", FETCH_CACHE);
  const { box, frame } = lab;
  const plain = FETCH_CACHE.files["app/page.tsx"];
  const reload = { reload: true } as const;
  const write = (options: string): Step => ({ edit: { "app/page.tsx": plain.replace('stock")', `stock", ${options})`) } });
  const stock = (left: number) => expect(frame.getByText(`在庫は${left}冊です`)).toBeVisible();
  await stock(30);
  // 返事を待ってから次へ進む。途中で開き直すと、残す前の返事を聞き直して数がずれる
  const steps: [Step, number][] = [
    [reload, 29],
    [reload, 28],
    [write('{ cache: "force-cache" }'), 27],
    [reload, 27],
    [write("{ next: { revalidate: 10 } }"), 26],
    [{ clock: 10 }, 26],
    [reload, 26],
    [reload, 25],
  ];
  for (const [step, left] of steps) {
    await perform(lab, step, FETCH_CACHE);
    await stock(left);
  }
  await expect(box.getByRole("img", { name: "達成", exact: true })).toHaveCount(3);
});

for (const theme of ["light", "dark", "dark-soft"])
  test(`幅360pxで横にはみ出さず、axeの重大な違反が無い（${theme}）`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: 360, height: 800 });
    await page.addInitScript((mode) => localStorage.setItem("theme-mode", mode), theme);
    const { box, frame } = await openLab(page, ROUTING, ROUTING_LAYOUT);
    await expect(frame.getByRole("heading", { name: "マイページ" })).toBeVisible();
    await box.getByRole("button", { name: "ファイルを足す" }).click();
    for (const tab of ["サーバーの記録", "ブラウザに届いた物"]) {
      await box.getByRole("tab", { name: tab }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      const { violations } = await new AxeBuilder({ page })
        .include("section:has(> div > h3)")
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(violations.filter(({ impact }) => impact === "critical" || impact === "serious").map(({ id, nodes }) => [id, nodes[0].html])).toEqual([]);
    }
  });

test("画像は、sizesに書いた幅に合う候補が選ばれる", async ({ page }) => {
  const { box, frame } = await openLab(page, OPTIMIZATION, IMAGE_SIZES);
  await box.getByRole("button", { name: "答えを見る" }).click();
  await expect(frame.locator("img[sizes='50vw']")).toHaveCount(2);
  await expect
    .poll(() => frame.locator("img").evaluateAll((images) => (images as HTMLImageElement[]).map(({ srcset, currentSrc }) => currentSrc && srcset.split(", ").find((part) => part.startsWith(currentSrc))?.split(" ")[1])))
    .toEqual(["384w", "384w"]);
});

test("幅360pxで、検索とSNSの見本を矢印キーで開ける", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { box } = await openLab(page, OPTIMIZATION, META_CARD);
  const share = box.getByRole("tab", { name: "検索とSNS" });
  await expect(share).toHaveAttribute("aria-selected", "true");
  await share.focus();
  await page.keyboard.press("ArrowRight");
  await expect(box.getByRole("tab", { name: "サーバーの記録" })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(share).toBeFocused();
  await box.getByRole("button", { name: "答えを見る" }).click();
  await expect(box.getByRole("tabpanel").getByRole("img", { name: /の画像$/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  const { violations } = await new AxeBuilder({ page }).include("section:has(> div > h3)").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.filter(({ impact }) => impact === "critical" || impact === "serious").map(({ id, nodes }) => [id, nodes[0].html])).toEqual([]);
});
