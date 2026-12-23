// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

const byShop = (key: string) => `use std::collections::BTreeMap;

struct Row {
    shop: String,
    yen: i64,
}

fn total_by_shop(rows: &[Row]) -> BTreeMap<String, i64> {
    total_by(rows, ${key})
}

fn total_by(
    rows: &[Row],
    key: impl Fn(&Row) -> String,
) -> BTreeMap<String, i64> {
    let mut totals = BTreeMap::new();
    for row in rows {
        *totals.entry(key(row)).or_insert(0) += row.yen;
    }
    totals
}

fn main() {
    let rows = [990, 1290].map(|yen| Row {
        shop: "動画見放題".to_string(),
        yen,
    });
    println!("{:?}", total_by_shop(&rows));
}`;

export const SOURCES = {
  // 演習: 借りている行から、店名を持ち出す
  fixKey: byShop("|row| row.shop"),
  fixKeyBorrow: byShop("|row| &row.shop"),
  fixKeyClone: byShop("|row| row.shop.clone()"),
  fixKeyPair: byShop('|row| format!("{} {}円", row.shop, row.yen)'),
};
