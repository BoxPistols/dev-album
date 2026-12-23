// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

export const SOURCES = {
  read: `fn main() {
    let rows = vec![990, 7700];
    let count = &rows;
    let list = &rows;
    println!("{}件: {:?}", count.len(), list);
}`,
  write: `fn add(list: &mut Vec<i64>, yen: i64) {
    list.push(yen);
}

fn main() {
    let mut rows = vec![990];
    add(&mut rows, 7700);
    println!("{}件: {:?}", rows.len(), rows);
}`,

  // 演習: 読むだけの借用で書き換えようとする
  fixAdd: `fn add(list: &Vec<i64>, yen: i64) {
    list.push(yen);
}

fn main() {
    let mut rows = vec![990];
    rows.push(1290);
    add(&rows, 7700);
    println!("{}件", rows.len());
}`,
  fixAddArgOnly: `fn add(list: &mut Vec<i64>, yen: i64) {
    list.push(yen);
}

fn main() {
    let mut rows = vec![990];
    rows.push(1290);
    add(&rows, 7700);
    println!("{}件", rows.len());
}`,
  fixAddBoth: `fn add(list: &mut Vec<i64>, yen: i64) {
    list.push(yen);
}

fn main() {
    let mut rows = vec![990];
    rows.push(1290);
    add(&mut rows, 7700);
    println!("{}件", rows.len());
}`,
  fixAddMutName: `fn add(mut list: &Vec<i64>, yen: i64) {
    list.push(yen);
}

fn main() {
    let mut rows = vec![990];
    rows.push(1290);
    add(&rows, 7700);
    println!("{}件", rows.len());
}`,

  // 図: 借りている間に1件足す。rows.pushの行の場所だけが違う
  pushBefore: `fn main() {
    let mut rows = vec![990];
    rows.push(7700);
    let first = &rows[0];
    println!("{first}円");
}`,
  pushBetween: `fn main() {
    let mut rows = vec![990];
    let first = &rows[0];
    rows.push(7700);
    println!("{first}円");
}`,
  pushAfter: `fn main() {
    let mut rows = vec![990];
    let first = &rows[0];
    println!("{first}円");
    rows.push(7700);
}`,

  // 書き換える借用を、同時に2つ作る
  writeTwice: `fn main() {
    let mut rows = vec![990];
    let a = &mut rows;
    let b = &mut rows;
    a.push(7700);
    b.push(250);
}`,

  slice: `fn show(title: &str, rows: &[i64]) {
    println!("{title}: {:?}", rows);
}

fn main() {
    let shop = String::from("動画見放題");
    let rows = vec![990, 990, 1290];
    show(&shop, &rows);
    show("値上げの前", &rows[..2]);
}`,
};
