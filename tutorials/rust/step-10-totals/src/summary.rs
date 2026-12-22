use std::cmp::Reverse;
use std::collections::BTreeMap;

use crate::csv::Row;

/// 名前と合計額
pub struct Total {
    pub name: String,
    pub yen: i64,
}

/// 月ごとの合計。古い月から並ぶ
pub fn total_by_month(rows: &[Row]) -> Vec<Total> {
    total_by(rows, |row| row.month.label())
}

/// 店ごとの合計。金額の大きい順に並べる
pub fn total_by_shop(rows: &[Row]) -> Vec<Total> {
    let mut totals = total_by(rows, |row| row.shop.clone());
    totals.sort_by_key(|total| Reverse(total.yen));
    totals
}

/// keyが返す名前ごとに合計する
fn total_by(rows: &[Row], key: impl Fn(&Row) -> String) -> Vec<Total> {
    let mut totals = BTreeMap::new();
    for row in rows {
        *totals.entry(key(row)).or_insert(0) += row.yen;
    }
    totals
        .into_iter()
        .map(|(name, yen)| Total { name, yen })
        .collect()
}
