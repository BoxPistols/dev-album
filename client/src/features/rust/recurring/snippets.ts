// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

const countMonths = (month: string, create: string, add: string) => `${month} {
    year: u16,
    month: u8,
}

fn main() {
    let mut months = ${create}::new();
    // 10月に2回、払っている
    for month in [11, 10, 10] {
        months.${add}(Month { year: 2026, month });
    }
    for Month { year, month } in &months {
        println!("{year}-{month}");
    }
    println!("{}か月", months.len());
}`;

const inSet = (derive: string) =>
  countMonths(
    `use std::collections::BTreeSet;\n\n${derive}struct Month`,
    "BTreeSet",
    "insert",
  );

export const SOURCES = {
  // 演習: 同じ月は1回だけ数える
  fixOrder: inSet(""),
  fixOrderEq: inSet("#[derive(PartialEq, Eq)]\n"),
  fixOrderOrd: inSet("#[derive(PartialEq, Eq, PartialOrd, Ord)]\n"),
  fixOrderVec: countMonths("struct Month", "Vec", "push"),
};
