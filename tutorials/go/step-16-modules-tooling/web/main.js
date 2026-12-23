import { call } from "./api.js";

const find = (id) => document.getElementById(id);

/** 要素を作る。サイトから来た文字は、HTMLとして読まれないtextContentで入れる */
function make(tag, props = {}, ...children) {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children);
  return element;
}

/** 記事1件の行。siteNameは、いろいろなサイトの記事を並べるときに付ける */
function itemRow(item, siteName = "") {
  const title = item.title || "（題名なし）";
  const read = () => run("", () => call("POST", "read", { key: item.key }));
  return make(
    "li",
    {},
    item.url
      ? make("a", {
          id: `item ${siteName} ${item.key}`,
          href: item.url,
          target: "_blank",
          rel: "noopener noreferrer",
          textContent: title,
          onclick: () => item.unread && read(),
        })
      : make("span", { textContent: title }),
    make("span", {
      className: "note",
      textContent: [siteName, item.ago].filter(Boolean).join(" ・ "),
    }),
  );
}

/** サイト1つの行。開くと、記事が並ぶ */
function siteRow(site) {
  const items = site.items.slice(0, 10).map((item) => itemRow(item));
  const remove = make("button", {
    id: `remove ${site.url}`,
    type: "button",
    textContent: "外す",
    onclick: () => {
      if (!confirm(`「${site.name}」を外しますか？`)) return;
      run(`「${site.name}」を外しました`, () =>
        call("DELETE", "sites", { url: site.url }),
      );
    },
  });
  remove.setAttribute("aria-label", `${site.name}を外す`);
  const details = make(
    "details",
    { open: opened.has(site.url) },
    make("summary", { id: `open ${site.url}`, textContent: site.name }),
    make("ul", {}, ...items),
  );
  details.ontoggle = () =>
    details.open ? opened.add(site.url) : opened.delete(site.url);
  return make(
    "li",
    { className: "site" },
    details,
    remove,
    ...(site.error
      ? [make("p", { className: "error", textContent: `読めませんでした: ${site.error}` })]
      : []),
  );
}

/** 開いてあるサイトのURL。並べ直しても、開いたままにする */
const opened = new Set();
/** 前に並べたときの、新しい記事 */
let known;
let shown = "";

function show(sites) {
  const text = JSON.stringify(sites);
  if (text === shown) return;
  shown = text;
  const focused = document.activeElement.id;
  const fresh = sites
    .flatMap((site) => site.items.map((item) => ({ ...item, site: site.name })))
    .filter((item) => item.unread)
    .sort((a, b) => new Date(b.date ?? 0) - new Date(a.date ?? 0));
  find("count").textContent = fresh.length;
  document.title = fresh.length ? `(${fresh.length}) 更新チェッカー` : "更新チェッカー";
  find("fresh").replaceChildren(
    ...(fresh.length
      ? fresh.map((item) => itemRow(item, item.site))
      : [make("li", { className: "note", textContent: "いまはありません" })]),
  );
  find("sites").replaceChildren(
    ...(sites.length
      ? sites.map(siteRow)
      : [make("li", { className: "note", textContent: "サイトのURLを足してください" })]),
  );
  // 並べ直すと、選んでいた場所が外れる。同じ場所に戻す
  if (focused) find(focused)?.focus();
  notify(known ? fresh.filter((item) => !known.has(item.key)) : []);
  known = new Set(fresh.map((item) => item.key));
}

/** 増えた記事を、ブラウザの通知で知らせる */
function notify(items) {
  if (items.length === 0 || !canNotify() || Notification.permission !== "granted") return;
  const [first] = items;
  const rest = items.length > 1 ? ` ほか${items.length - 1}件` : "";
  const notification = new Notification(`${first.site}: ${first.title}${rest}`);
  notification.onclick = () => window.focus();
}

const canNotify = () => "Notification" in window;

/** 処理を1つ動かし、終わったら一覧を並べ直す */
async function run(done, action) {
  try {
    show(await action());
    if (done) find("status").textContent = done;
  } catch (error) {
    find("status").textContent = error.message;
  }
}

/** 待っている間、ボタンを押せないようにする */
async function busy(button, message, action) {
  button.disabled = true;
  find("status").textContent = message;
  await action();
  button.disabled = false;
  // 押せなくしたボタンからは、選んでいた場所が外れる。続けて押せるように戻す
  if (document.activeElement === document.body) button.focus();
}

find("check").onclick = (event) =>
  busy(event.currentTarget, "確かめています", () =>
    run("確かめました", () => call("POST", "check")),
  );
find("read-all").onclick = () =>
  run("すべて既読にしました", () => call("POST", "read", {}));
find("add").onsubmit = (event) => {
  event.preventDefault();
  busy(event.submitter, "フィードを探しています", () =>
    run("サイトを足しました", async () => {
      const sites = await call("POST", "sites", { url: find("url").value });
      find("url").value = "";
      return sites;
    }),
  );
};
find("notify").hidden = !canNotify() || Notification.permission !== "default";
find("notify").onclick = async (event) => {
  const button = event.currentTarget;
  const answer = await Notification.requestPermission();
  button.hidden = answer !== "default";
  find("status").textContent =
    answer === "granted" ? "新しい記事があれば知らせます" : "通知は使いません";
};

const refresh = () => call("GET", "sites");
await run("準備ができました", refresh);
setInterval(() => run("", refresh), 10_000);
