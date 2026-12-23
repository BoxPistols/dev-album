// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

const collect = (next: string) => `struct Row {
    month: u8,
    yen: i64,
}

fn main() {
    let rows = vec![
        Row { month: 8, yen: 990 },
        Row { month: 9, yen: 1290 },
    ];
    // 9月の支払いを集める
    let ${next};
    println!("{}件", next.len());
    for row in next {
        println!("{}円", row.yen);
    }
}`;

const FILTER = "rows.iter().filter(|row| row.month == 9)";

export const SOURCES = {
  // 演習: 集める入れ物の型を書く
  fixCollect: collect(`next = ${FILTER}.collect()`),
  fixCollectLazy: collect(`next = ${FILTER}`),
  fixCollectOwn: collect(`next: Vec<Row> = ${FILTER}.collect()`),
  fixCollectBorrow: collect(`next: Vec<&Row> = ${FILTER}.collect()`),
};
