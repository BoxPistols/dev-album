// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

/** 図（SplitTracer）の動きを、実物のsplit_lineと比べるための行 */
export const SPLIT_CASES = [
  "2026/09/03,動画見放題,1290",
  '2026/09/21,"本, 雑誌のあおぞら",1980',
  '2026/10/09,スーパーみどり,"4,280"',
  "",
  ",,",
  '"閉じていない,300',
];

const clean = (arm: string) => `/// 金額の文字列から、数字だけを取り出す
fn clean(text: &str) -> String {
    let mut digits = String::new();
    for c in text.chars() {
        match c {
            '0'..='9' => digits.push(c),${arm && `\n            ${arm}`}
        }
    }
    digits
}

fn main() {
    println!("{}", clean("1,280円"));
}`;

export const SOURCES = {
  length: `fn main() {
    let shop = "動画見放題";
    println!("{}バイト", shop.len());
    println!("{}文字", shop.chars().count());
}`,
  cases: `/// 1行をカンマで分ける。"で囲んだカンマは区切りにしない
pub fn split_line(line: &str) -> Vec<String> {
    let mut cells = Vec::new();
    let mut cell = String::new();
    let mut quoted = false;
    for c in line.chars() {
        match c {
            '"' => quoted = !quoted,
            // takeは、cellの中身を取り出して、空の文字列に置き換える
            ',' if !quoted => cells.push(std::mem::take(&mut cell)),
            _ => cell.push(c),
        }
    }
    cells.push(cell);
    cells
}

fn main() {
    for line in ${JSON.stringify(SPLIT_CASES)} {
        println!("{:?}", split_line(line));
    }
}`,
  fixMatch: clean(""),
  fixMatchComma: clean("',' => {}"),
  fixMatchBoth: clean("',' | '円' => {}"),
  fixMatchRest: clean("_ => {}"),
};
