// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

const collect = (type: string, end = "\n        .collect()") => `struct Row {
    month: u8,
    yen: i64,
}

fn main() {
    let rows = vec![
        Row { month: 8, yen: 990 },
        Row { month: 9, yen: 1290 },
    ];
    // 9月の支払いを集める
    let payments${type} = rows
        .iter()
        .filter(|row| row.month == 9)${end};
    println!("{}件", payments.len());
    for row in payments {
        println!("{}円", row.yen);
    }
}`;

export const SOURCES = {
  // 演習: 集める入れ物の型を書く
  fixCollect: collect(""),
  fixCollectLazy: collect("", ""),
  fixCollectOwn: collect(": Vec<Row>"),
  fixCollectBorrow: collect(": Vec<&Row>"),
};
