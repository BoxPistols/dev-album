// デプロイでバージョンが入れ替わったとき、Service Workerを登録済みのブラウザでも画面が出るかを確かめる。
// 使い方: pnpm build:client && pnpm check:sw-update [--old <以前のdist/public>]
// --oldを省くと、いまのビルドのファイル名だけを変えたものを「以前のバージョン」として使う。
import { createServer } from "node:http";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { chromium } from "playwright";

const newDir = resolve(import.meta.dirname, "../dist/public");
const oldArg = process.argv.indexOf("--old");
const oldDir = oldArg > 0 ? resolve(process.argv[oldArg + 1]) : null;
const HEADING = "h1";
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".wasm": "application/wasm",
  ".webmanifest": "application/manifest+json",
};

if (!existsSync(join(newDir, "sw.js"))) {
  console.error(`${newDir}にビルド結果がない。先にpnpm build:clientを実行する`);
  process.exit(1);
}

// 以前のバージョンを作るための置き換え表（エントリとLandingのファイル名、precacheのrevision）
const aliases = oldDir
  ? []
  : readdirSync(join(newDir, "assets"))
      .filter((f) => /^(index|Landing)-.*\.js$/.test(f))
      .map((f) => [f, f.replace(/-.*\.js$/, (m) => `-old${m.slice(4)}`)]);
if (!oldDir) {
  const rev = readFileSync(join(newDir, "sw.js"), "utf8").match(
    /url:"index\.html",revision:"([^"]+)"/,
  )?.[1];
  if (!rev) throw new Error("sw.jsにindex.htmlのrevisionが見つからない");
  aliases.push([rev, "0".repeat(rev.length)]);
}

let version = "old";
const server = createServer((req, res) => {
  const isOld = version === "old";
  const root = isOld && oldDir ? oldDir : newDir;
  let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const rename = isOld ? aliases : [];
  // 以前のバージョンでは、新しいバージョンのファイル名は存在しない
  if (rename.some(([now]) => path.endsWith(now))) return void res.writeHead(404).end();
  for (const [now, old] of rename) path = path.replace(old, now);

  let file = join(root, path);
  if (!existsSync(file) || statSync(file).isDirectory()) {
    // vercel.jsonのrewritesと同じく、assetsとvendorは404、ほかはindex.html
    if (/^\/(assets|vendor)\//.test(path)) return void res.writeHead(404).end();
    file = join(root, "index.html");
  }
  let body = readFileSync(file);
  if (rename.length && /\.(js|html)$/.test(file)) {
    body = rename.reduce((s, [now, old]) => s.replaceAll(now, old), body.toString());
  }
  res.writeHead(200, {
    "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
    "Cache-Control": "public, max-age=0, must-revalidate",
  });
  res.end(body);
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}/`;

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
let failed = false;

async function step(name, run) {
  try {
    await run();
    console.log(`OK  ${name}`);
  } catch (error) {
    failed = true;
    console.error(`NG  ${name}\n    ${String(error.message).split("\n")[0]}`);
  }
}

async function open() {
  const context = await browser.newContext();
  const page = await context.newPage();
  page.loads = 0;
  page.missing = [];
  page.on("load", () => page.loads++);
  page.on("response", (r) => r.status() === 404 && page.missing.push(r.url()));
  return { context, page };
}
const visible = (page) => page.locator(HEADING).first().waitFor({ timeout: 10_000 });
const waitForWorker = (page) =>
  page.waitForFunction(() => navigator.serviceWorker.controller?.state === "activated");

version = "new";
await step("初めての訪問で画面が出て、勝手に読み直さない", async () => {
  const { context, page } = await open();
  await page.goto(base);
  await visible(page);
  await waitForWorker(page);
  await page.waitForTimeout(1500);
  if (page.loads !== 1) throw new Error(`読み込みが${page.loads}回あった`);
  if (page.missing.length) throw new Error(`404: ${page.missing.join(", ")}`);
  await context.close();
});

version = "old";
{
  const { context, page } = await open();
  await page.goto(base);
  await waitForWorker(page);
  // ブラウザが保存したページのファイルを消し、「登録だけ済んで、その画面のファイルは持っていない」状態にする
  await page.evaluate(() => caches.delete("app-assets"));
  await page.goto("about:blank");
  version = "new";

  await step("デプロイ後の再訪で画面が出る", async () => {
    await page.goto(base);
    await visible(page);
    if (!oldDir && page.missing.length) throw new Error(`404: ${page.missing.join(", ")}`);
  });
  await step("次の再訪では404が出ない", async () => {
    await page.waitForTimeout(1500);
    await waitForWorker(page);
    page.missing.length = 0;
    await page.goto(base);
    await visible(page);
    if (page.missing.length) throw new Error(`404: ${page.missing.join(", ")}`);
  });
  // Rustの講座のはじめのページは、wasmを読めたときだけ「件を集計しました」と出す（サンプルの結果は、読み込む前から出ている）
  const openWasmPage = async () => {
    await page.goto(`${base}rust`);
    await page.getByText("件を集計しました").waitFor({ timeout: 10_000 });
  };
  await step("オフラインでも、開いたことのある画面と、wasmの図が出る", async () => {
    await openWasmPage();
    await page.goto(base);
    await visible(page);
    await page.waitForTimeout(500);
    await context.setOffline(true);
    server.closeAllConnections();
    await page.reload();
    await visible(page);
    await openWasmPage();
  });
  await context.close();
}

await browser.close();
server.close();
process.exit(failed ? 1 : 0);
