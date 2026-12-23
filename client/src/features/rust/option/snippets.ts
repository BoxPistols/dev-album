/** 金額の列を、読めたものだけ数えて足す。bodyは、ループの中身 */
const sum = (...body: string[]) => `fn read_yen(cell: &str) -> Option<i64> {
    cell.parse().ok()
}

fn main() {
    let mut count = 0;
    let mut sum = 0;
    for cell in ["990", "合計", "1290"] {
${body.map((line) => `        ${line}`).join("\n")}
    }
    println!("{count}件で{sum}円");
}`;

export const SOURCES = {
  fixSum: sum("sum += read_yen(cell);", "count += 1;"),
  fixSumUnwrap: sum("sum += read_yen(cell).unwrap();", "count += 1;"),
  fixSumZero: sum("sum += read_yen(cell).unwrap_or(0);", "count += 1;"),
  fixSumIfLet: sum(
    "if let Some(yen) = read_yen(cell) {",
    "    sum += yen;",
    "    count += 1;",
    "}",
  ),
};
