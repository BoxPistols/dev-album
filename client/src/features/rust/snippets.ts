// Rustマニュアルに載せるコードの正本。
// 実行結果とコンパイルエラーは手で書かず、`pnpm check:rust --write`が
// 実際のrustcに通した結果をrecorded.jsonへ書き出したものを画面で使う。

export const SNIPPETS = {
  scope: `fn main() {
    {
        let shop = String::from("喫茶");
        println!("{shop}");
    }
    println!("ブロックの外");
}`,
  move: `fn main() {
    let shop = String::from("喫茶");
    let saved = shop;
    println!("{saved}");
}`,
  copy: `fn main() {
    let yen = 990;
    let saved = yen;
    println!("{yen} {saved}");
}`,
  clone: `fn main() {
    let shop = String::from("喫茶");
    let saved = shop.clone();
    println!("{shop} {saved}");
}`,
  callMove: `fn show(name: String) {
    println!("店名: {name}");
}

fn main() {
    let shop = String::from("喫茶");
    show(shop);
    println!("おわり");
}`,
  callBorrow: `fn show(name: &str) {
    println!("店名: {name}");
}

fn main() {
    let shop = String::from("喫茶");
    show(&shop);
    println!("{shop}の集計へ");
}`,

  // 演習1: 移動したあとの変数を使う
  fixMove: `fn main() {
    let shop = String::from("喫茶");
    let saved = shop;
    println!("{shop} {saved}");
}`,
  fixMoveMut: `fn main() {
    let shop = String::from("喫茶");
    let mut saved = shop;
    println!("{shop} {saved}");
}`,
  fixMoveBorrow: `fn main() {
    let shop = String::from("喫茶");
    let saved = &shop;
    println!("{shop} {saved}");
}`,
  fixMoveClone: `fn main() {
    let shop = String::from("喫茶");
    let saved = shop.clone();
    println!("{shop} {saved}");
}`,

  // 演習2: 関数に渡したあとで使う
  fixCall: `fn total(yen: Vec<i64>) -> i64 {
    yen.iter().sum()
}

fn main() {
    let rows = vec![990, 300, 1280];
    let sum = total(rows);
    println!("{}件で{sum}円", rows.len());
}`,
  fixCallArgOnly: `fn total(yen: Vec<i64>) -> i64 {
    yen.iter().sum()
}

fn main() {
    let rows = vec![990, 300, 1280];
    let sum = total(&rows);
    println!("{}件で{sum}円", rows.len());
}`,
  fixCallBorrow: `fn total(yen: &[i64]) -> i64 {
    yen.iter().sum()
}

fn main() {
    let rows = vec![990, 300, 1280];
    let sum = total(&rows);
    println!("{}件で{sum}円", rows.len());
}`,
  fixCallClone: `fn total(yen: Vec<i64>) -> i64 {
    yen.iter().sum()
}

fn main() {
    let rows = vec![990, 300, 1280];
    let sum = total(rows.clone());
    println!("{}件で{sum}円", rows.len());
}`,
} as const;

export type SnippetId = keyof typeof SNIPPETS;
