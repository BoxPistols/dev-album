import init, { Meisai } from "./pkg/meisai.js";

const find = (id) => document.getElementById(id);
const yen = (value) => `${value.toLocaleString("ja-JP")}円`;

/** 項目を並べる。店名は外から来た文字なので、HTMLとして読まれないtextContentで入れる */
function fill(id, items, empty) {
  const max = Math.max(1, ...items.map((item) => item.bar ?? 0));
  const rows = items.map(({ name, value, note, bar }) => {
    const row = document.createElement("li");
    for (const text of [name, value, note]) {
      if (text === undefined) continue;
      const span = document.createElement("span");
      span.textContent = text;
      row.append(span);
    }
    if (bar !== undefined) {
      row.className = "bar";
      row.style.setProperty("--rate", Math.max(0, bar / max));
    }
    return row;
  });
  if (rows.length === 0 && empty) {
    const row = document.createElement("li");
    row.textContent = empty;
    rows.push(row);
  }
  find(id).replaceChildren(...rows);
}

/** 明細を1つずつRustに足し、まとめた結果を画面に並べる */
function show(files) {
  const meisai = new Meisai();
  const notes = [];
  for (const { name, text } of files) {
    try {
      const skipped = meisai.add(text);
      if (skipped.length > 0) {
        notes.push(`${name}: ${skipped.join("、")}行目を読めずに飛ばしました`);
      }
    } catch (error) {
      notes.push(`${name}: ${error.message}`);
    }
  }
  const report = JSON.parse(meisai.report());
  const { count, recurring, raises, months, shops } = report;
  find("status").textContent = `${count}件を集計しました`;
  fill("notes", notes.map((name) => ({ name })));
  find("yearly").textContent = yen(
    recurring.reduce((sum, item) => sum + item.yen * 12, 0),
  );
  fill(
    "recurring",
    recurring.map((item) => ({
      name: item.shop,
      value: `月${yen(item.yen)}`,
      note: `${item.months}か月連続`,
    })),
    "同じ店・同じ金額が3か月続く支払いはありません",
  );
  fill(
    "raises",
    raises.map((item) => ({
      name: item.shop,
      value: `${yen(item.before)} → ${yen(item.after)}`,
      note: `${item.since}から`,
    })),
    "見つかりませんでした",
  );
  const bars = (items) =>
    items.map(({ name, yen: value }) => ({ name, value: yen(value), bar: value }));
  fill("months", bars(months));
  fill("shops", bars(shops.slice(0, 5)));
  find("result").hidden = count === 0;
}

/** カードの明細には、Shift_JISのものがある。UTF-8として読めなければShift_JISで読む */
function decode(bytes) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("shift_jis").decode(bytes);
  }
}

async function readFile(file) {
  return { name: file.name, text: decode(await file.arrayBuffer()) };
}

await init();
const response = await fetch("sample.csv");
const sample = { name: "サンプル", text: await response.text() };

/** 選んである明細を集計する。無ければ、サンプルを集計する */
async function update() {
  const files = [...find("files").files];
  show(files.length > 0 ? await Promise.all(files.map(readFile)) : [sample]);
}

find("files").addEventListener("change", update);
// 前の選択を消しておくと、同じファイルを選び直してもchangeが起きる
find("files").addEventListener("click", (event) => {
  event.target.value = "";
});
find("sample").addEventListener("click", () => {
  find("files").value = "";
  update();
});
await update();
