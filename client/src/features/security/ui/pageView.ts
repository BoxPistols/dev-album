// 模擬サーバーの応答を、画面に「見るだけ」の形で出すための変換。
//
// 応答のHTMLはsandbox属性を空にしたiframe（スクリプトもフォームも動かない）に入れる。
// そのうえで、学習者が操作できるフォームとリンクはここで取り出し、React側の部品として並べる。
// ページに入り込んだスクリプトは実行せず、「実際のブラウザならここで動く」印を付けて見せる。

export interface PageField {
  name: string;
  type: string;
  value: string;
  label: string;
  multiline: boolean;
}

export interface PageForm {
  action: string;
  method: string;
  enctype: string;
  fields: PageField[];
  submitLabel: string;
}

export interface PageLink {
  href: string;
  text: string;
}

export interface ScriptableFinding {
  kind: "script" | "handler" | "javascript-url";
  snippet: string;
}

export interface PageModel {
  title: string;
  /** iframeのsrcdocに入れるHTML */
  srcdoc: string;
  forms: PageForm[];
  links: PageLink[];
  /** ページの中にある、ブラウザがスクリプトとして実行する要素 */
  scriptable: ScriptableFinding[];
}

const MARK_STYLE = "outline:2px dashed #d4380d;outline-offset:2px;";

function styles(dark: boolean): string {
  const c = dark
    ? {
        bg: "#232429",
        fg: "#e7e7ea",
        muted: "#b0b0b8",
        card: "#2c2d33",
        border: "#4a4b53",
        accent: "#a9cdfb",
        warn: "#ffb59e",
        warnBg: "#3a2620",
      }
    : {
        bg: "#ffffff",
        fg: "#2f2f37",
        muted: "#5f5f68",
        card: "#f5f5f6",
        border: "#d9d9de",
        accent: "#1f5cdb",
        warn: "#a8320c",
        warnBg: "#fff1eb",
      };
  return `
:root{color-scheme:${dark ? "dark" : "light"}}
*{box-sizing:border-box}
html{-webkit-font-smoothing:antialiased}
body{margin:0;font:14px/1.7 system-ui,-apple-system,"Hiragino Sans","Noto Sans JP",sans-serif;background:${c.bg};color:${c.fg}}
header{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 14px;border-bottom:1px solid ${c.border};background:${c.card}}
header .brand{font-weight:700}
header nav{display:flex;align-items:center;gap:12px;font-size:13px}
main{padding:14px}
h1{font-size:18px;margin:0 0 10px}h2{font-size:15px;margin:16px 0 6px}
a,.lab-link{color:${c.accent};text-decoration:underline}
p{margin:0 0 10px}
form{display:flex;flex-direction:column;gap:8px;align-items:flex-start;margin:0 0 14px}
form.inline{display:inline-flex;flex-direction:row;margin:0}
label{display:flex;flex-direction:column;gap:2px;font-size:13px;color:${c.muted}}
input,textarea,select,button{font:inherit;padding:4px 8px;border:1px solid ${c.border};border-radius:6px;background:${c.bg};color:${c.fg}}
button{background:${c.card}}
input:disabled,textarea:disabled,select:disabled,button:disabled{opacity:1;cursor:default}
table{border-collapse:collapse;margin:0 0 14px;font-size:13px}
th,td{border:1px solid ${c.border};padding:4px 8px;text-align:left;vertical-align:top}
th{background:${c.card}}
pre{background:${c.card};border:1px solid ${c.border};border-radius:6px;padding:8px;white-space:pre-wrap;word-break:break-all;font-size:12px}
.error{color:${c.warn};font-weight:600}
.notice{font-weight:600}
.card{border:1px solid ${c.border};border-radius:8px;padding:10px;margin:0 0 10px;background:${c.card}}
.lab-script{display:inline-block;margin:2px 0;padding:2px 8px;border-radius:6px;background:${c.warnBg};color:${c.warn};font:12px/1.6 ui-monospace,Menlo,monospace;${MARK_STYLE}}
.lab-system{padding:20px;color:${c.muted}}
.lab-system h1{color:${c.fg}}
`;
}

function labelFor(doc: Document, input: Element): string {
  const id = input.getAttribute("id");
  if (id) {
    const label = doc.querySelector(`label[for="${CSS.escape(id)}"]`);
    if (label?.textContent) return label.textContent.trim();
  }
  const wrapping = input.closest("label");
  if (wrapping) {
    const clone = wrapping.cloneNode(true) as Element;
    clone
      .querySelectorAll("input,textarea,select")
      .forEach((el) => el.remove());
    const text = clone.textContent?.trim();
    if (text) return text;
  }
  return input.getAttribute("placeholder") ?? input.getAttribute("name") ?? "";
}

/** ブラウザが実行するscriptのtype（HTML仕様のJavaScript MIME型とmodule） */
const EXECUTABLE_SCRIPT_TYPES = new Set([
  "",
  "module",
  "application/ecmascript",
  "application/javascript",
  "application/x-ecmascript",
  "application/x-javascript",
  "text/ecmascript",
  "text/javascript",
  "text/javascript1.0",
  "text/javascript1.1",
  "text/javascript1.2",
  "text/javascript1.3",
  "text/javascript1.4",
  "text/javascript1.5",
  "text/jscript",
  "text/livescript",
  "text/x-ecmascript",
  "text/x-javascript",
]);

function isExecutableScript(script: Element): boolean {
  const type = script.getAttribute("type");
  if (type === null) return true;
  return EXECUTABLE_SCRIPT_TYPES.has(type.trim().toLowerCase());
}

function escape(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function systemPage(title: string, detail: string): string {
  return `<div class="lab-system"><h1>${escape(title)}</h1><p>${escape(detail)}</p></div>`;
}

function wrap(body: string, head: string, dark: boolean): string {
  // 枠の中では一切の通信を止める。sandboxが空なのでスクリプトも動かない
  return `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><style>${styles(dark)}</style>${head}</head><body>${body}</body></html>`;
}

export function buildPageModel(
  url: string,
  response: {
    status: number;
    headers: [string, string][];
    body: string;
  } | null,
  dark: boolean,
): PageModel {
  const empty = { forms: [], links: [], scriptable: [] };
  if (!response) {
    return {
      title: "",
      srcdoc: wrap(systemPage("読み込み中", ""), "", dark),
      ...empty,
    };
  }
  const header = (name: string) =>
    response.headers.find(([key]) => key.toLowerCase() === name)?.[1] ?? "";
  if (response.status === 0) {
    return {
      title: "接続できません",
      srcdoc: wrap(
        systemPage("このサイトにアクセスできません", response.body),
        "",
        dark,
      ),
      ...empty,
    };
  }
  const type = header("content-type");
  if (!/text\/html/i.test(type)) {
    let text = response.body;
    if (/json/i.test(type)) {
      try {
        text = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        // JSONとして読めなければそのまま出す
      }
    }
    return {
      title: url,
      srcdoc: wrap(`<pre style="margin:12px">${escape(text)}</pre>`, "", dark),
      ...empty,
    };
  }

  const doc = new DOMParser().parseFromString(response.body, "text/html");
  const scriptable: ScriptableFinding[] = [];

  // スクリプトは実行せず、見える印に置き換える
  doc.querySelectorAll("script").forEach((script) => {
    // type="application/json" などデータ用のscriptはブラウザが実行しないので数えない
    if (!isExecutableScript(script)) {
      script.remove();
      return;
    }
    const source = script.getAttribute("src");
    const snippet = source
      ? `<script src="${source}">`
      : (script.textContent ?? "").trim();
    scriptable.push({ kind: "script", snippet: snippet.slice(0, 120) });
    const mark = doc.createElement("span");
    mark.className = "lab-script";
    mark.textContent = `<script> ${snippet.slice(0, 60)}`;
    mark.title = "実際のブラウザでは、ここでスクリプトが実行される";
    script.replaceWith(mark);
  });
  doc.querySelectorAll("*").forEach((element) => {
    for (const attribute of Array.from(element.attributes)) {
      const handler = /^on/i.test(attribute.name);
      const jsUrl =
        ["href", "xlink:href", "src", "action", "formaction"].includes(
          attribute.name.toLowerCase(),
        ) && /^\s*javascript:/i.test(attribute.value);
      if (!handler && !jsUrl) continue;
      scriptable.push({
        kind: handler ? "handler" : "javascript-url",
        snippet: `${attribute.name}="${attribute.value}"`.slice(0, 120),
      });
      element.removeAttribute(attribute.name);
      element.setAttribute(
        "style",
        `${element.getAttribute("style") ?? ""};${MARK_STYLE}`,
      );
      element.setAttribute(
        "title",
        `実際のブラウザでは ${attribute.name} のスクリプトが動く`,
      );
    }
  });

  const forms: PageForm[] = Array.from(doc.querySelectorAll("form")).map(
    (form) => {
      const fields: PageField[] = [];
      form
        .querySelectorAll("input[name],textarea[name],select[name]")
        .forEach((input) => {
          const type = (
            input.getAttribute("type") ?? input.tagName.toLowerCase()
          ).toLowerCase();
          if (type === "submit" || type === "button" || type === "file") return;
          fields.push({
            name: input.getAttribute("name") ?? "",
            type,
            value:
              input.tagName === "TEXTAREA"
                ? (input.textContent ?? "")
                : (input.getAttribute("value") ?? ""),
            label: labelFor(doc, input),
            multiline: input.tagName === "TEXTAREA",
          });
        });
      let action = url;
      try {
        action = new URL(form.getAttribute("action") ?? "", url).href;
      } catch {
        // 読めない送信先は元のページにする
      }
      const submit = form.querySelector("button, input[type=submit]");
      return {
        action,
        method: (form.getAttribute("method") ?? "GET").toUpperCase(),
        enctype: form.getAttribute("enctype") ?? "",
        fields,
        submitLabel:
          submit?.textContent?.trim() ||
          submit?.getAttribute("value") ||
          "送信",
      };
    },
  );

  const links: PageLink[] = [];
  doc.querySelectorAll("a, area").forEach((anchor) => {
    // svgのリンクは、行き先をxlink:hrefにも書ける
    const raw =
      anchor.getAttribute("href") ?? anchor.getAttribute("xlink:href");
    if (raw === null) return;
    try {
      const href = new URL(raw, url).href;
      if (!links.some((l) => l.href === href)) {
        links.push({ href, text: anchor.textContent?.trim() || href });
      }
    } catch {
      // 読めないリンクは並べない
    }
    // 枠の中のリンクは押しても動かない。見た目だけ残す
    anchor.removeAttribute("href");
    anchor.removeAttribute("xlink:href");
    anchor.classList.add("lab-link");
  });
  doc.querySelectorAll("img").forEach((image) => {
    const src = image.getAttribute("src") ?? "";
    if (!/^data:/i.test(src)) image.removeAttribute("src");
  });
  // templateも取り除く。枠の中でシャドウDOMになり、上の処理が届かないリンクを持ち込めるため
  doc
    .querySelectorAll(
      "iframe, object, embed, base, link, meta[http-equiv], template",
    )
    .forEach((el) => el.remove());
  // svgのアニメーションは、外したhrefを枠の中で付け直せるので、hrefを動かすものを取り除く
  doc.querySelectorAll("set, animate").forEach((el) => {
    const target = el.getAttribute("attributeName");
    if (target === "href" || target === "xlink:href") el.remove();
  });
  // 枠の中のフォームは見た目だけ。入力と送信は枠の下のフォームで行う
  doc.querySelectorAll("input, textarea, select, button").forEach((el) => {
    el.setAttribute("disabled", "");
    el.setAttribute("tabindex", "-1");
  });

  return {
    title: doc.title,
    srcdoc: wrap(doc.body.innerHTML, "", dark),
    forms,
    links,
    scriptable,
  };
}
