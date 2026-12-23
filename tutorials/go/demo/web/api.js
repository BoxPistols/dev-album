// 見本では、Goのサーバーの代わりに、ブラウザの中で動くGo（koshin.wasm）を呼ぶ。
import "./wasm_exec.js";

// Androidのブラウザは、画面のコードから直接出す通知に対応していない。ボタンごと出さない
if (navigator.userAgent.includes("Android")) delete globalThis.Notification;

const SITES = [
  ["cafe", "駅前カフェ"],
  ["library", "みなみ図書館"],
  ["photo", "散歩の写真帖"],
  ["bread", "角のパン屋"],
];

function invoke(name, input = {}) {
  return new Promise((resolve, reject) => {
    globalThis.koshin(name, input, (error, sites) =>
      error ? reject(new Error(error)) : resolve(sites),
    );
  });
}

async function start() {
  const go = new Go();
  const ready = new Promise((resolve) => {
    globalThis.koshinReady = resolve;
  });
  const response = fetch(new URL("koshin.wasm", import.meta.url));
  const { instance } = await WebAssembly.instantiateStreaming(response, go.importObject);
  go.run(instance);
  await ready;
  await invoke("POST check");
  // 「いま確かめる」を押すと見つかる記事を、1件出しておく
  await invoke("POST post", { key: "cafe" });
}
const started = start();

export async function call(method, path, input) {
  try {
    await started;
  } catch {
    throw new Error("見本を読み込めませんでした。ページを開き直してください");
  }
  return invoke(`${method} ${path}`, input);
}

/** 練習用のサイトの側の操作。見本だけにある */
function makePanel() {
  const panel = document.createElement("section");
  panel.className = "practice";
  panel.innerHTML = `
    <h2>練習用のサイト（この見本だけ）</h2>
    <p class="note" id="practice-note">駅前カフェが、新しい記事を1件出しました。「いま確かめる」を押すと見つかります。</p>
    <ul></ul>`;
  const note = panel.querySelector("p");
  note.setAttribute("role", "status");
  for (const [key, name] of SITES) {
    const row = document.createElement("li");
    row.innerHTML = `
      <span></span>
      <button type="button">記事を出す</button>
      <label><input type="checkbox" /> 返事をしない</label>`;
    const [title, button, label] = row.children;
    title.textContent = name;
    button.setAttribute("aria-label", `${name}が記事を出す`);
    button.onclick = async () => {
      await call("POST", "post", { key });
      note.textContent = `${name}が、新しい記事を出しました。「いま確かめる」を押すと見つかります。`;
    };
    const box = label.querySelector("input");
    box.setAttribute("aria-label", `${name}が返事をしない`);
    box.onchange = async () => {
      await call("POST", "silent", { key });
      note.textContent = box.checked
        ? `${name}は、返事をしなくなりました。確かめると、10秒待ってから、ほかのサイトの結果と一緒に理由が出ます。`
        : `${name}は、返事をするようになりました。`;
    };
    panel.querySelector("ul").append(row);
  }
  const style = document.createElement("link");
  style.rel = "stylesheet";
  style.href = new URL("practice.css", import.meta.url).href;
  document.head.append(style);
  document.querySelector("section").before(panel);
}
makePanel();

// 練習用のサイトは、このページの中にだけある。記事を開く代わりに、開く先を伝える
document.addEventListener("click", (event) => {
  const link = event.target.closest?.('a[href^="http://localhost:9000"]');
  if (!link) return;
  event.preventDefault();
  document.getElementById("status").textContent =
    "アプリでは、ここでサイトの記事が開きます";
});
