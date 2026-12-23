import type { Patch, RunSpec } from "../core/records";

/**
 * 記録は2つの出力（結果とエラー）を別々に受け取るので、続けて出すと、まれに順番が入れ替わる。
 * エラーを出す前に少し待って、ターミナルで見える順番にそろえる
 */
const inOrder: Patch = {
  file: "src/main.rs",
  from: '        eprintln!("{error}");',
  to: '        std::thread::sleep(std::time::Duration::from_millis(50));\n        eprintln!("{error}");',
};

/** ページに置く練習用の明細。中身は、前のページの明細と同じ */
const cardB: Patch = {
  file: "card-b.csv",
  copyOf: "../../client/src/features/rust/result/card-b.csv",
};

/** 図で使う店名のほか、1バイトと2バイトの混ざり方が違うもの */
export const NAMES = [
  "喫茶こもれび",
  "動画見放題",
  "Books & 珈琲",
  "本, 雑誌のあおぞら",
  "ソース表示～①㈱髙",
  "ｶﾌｪ",
  // Shift_JISで保存すると、UTF-8の©と同じバイトになる
  "ﾂｩ",
];

export const RUNS = {
  sample: { step: "step-09-file", cmd: "cargo run -- sample.csv" },
  noArgs: { step: "step-09-file", cmd: "cargo run" },
  noFile: {
    step: "step-09-file",
    cmd: "cargo run -- nai.csv",
    patch: [inOrder],
  },
  noColumn: {
    step: "step-09-file",
    cmd: "cargo run -- sample.csv",
    patch: [
      { file: "sample.csv", from: "日付,店名,金額", to: "日付,店名" },
      inOrder,
    ],
  },
  // 記録に置けるのはUTF-8の文字だけなので、動かす直前にShift_JISで保存する
  shiftJis: {
    step: "step-09-file",
    cmd: "cargo run -- card-sjis.csv",
    patch: [
      cardB,
      {
        file: "src/main.rs",
        from: "fn main() {\n",
        to: `fn main() {
    let (bytes, _, _) = SHIFT_JIS.encode(include_str!("../card-b.csv"));
    fs::write("card-sjis.csv", bytes).unwrap();
`,
      },
    ],
  },
  // encoding.tsが、実物のread_textと同じ結果になるかを確かめるための記録。ページには出さない。
  // 1行に1つずつ、保存したバイト・read_textの結果・UTF-8のバイトをShift_JISとして読んだ結果を、数で出す
  encodings: {
    step: "step-09-file",
    cmd: "cargo run -- card-b.csv",
    patch: [
      cardB,
      {
        file: "src/main.rs",
        from: "fn main() {\n",
        to: `fn main() {
    let codes = |text: &str| text.chars().map(u32::from).collect::<Vec<_>>();
    let names = ${JSON.stringify(NAMES)};
    for text in names.into_iter().chain([include_str!("../card-b.csv")]) {
        let (bytes, _, _) = SHIFT_JIS.encode(text);
        fs::write("name.txt", &bytes).unwrap();
        let read = codes(&read_text("name.txt").unwrap());
        let garbled = codes(&SHIFT_JIS.decode(text.as_bytes()).0);
        println!("[{bytes:?}, {read:?}, {garbled:?}]");
    }
`,
      },
    ],
  },
} satisfies Record<string, RunSpec>;
