use std::cmp::Reverse;
use std::collections::{BTreeMap, BTreeSet};

use crate::csv::{Month, Row};

/// 名前と合計額
pub struct Total {
    pub name: String,
    pub yen: i64,
}

/// 毎月続いている支払い
pub struct Recurring {
    pub shop: String,
    pub yen: i64,
    /// 続いている月の数
    pub months: usize,
}

/// 続いた月がこの数以上なら、毎月の支払いとみなす
const MIN_MONTHS: usize = 3;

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

/// 同じ店・同じ金額の支払いが、いまも毎月続いているものを探す
pub fn find_recurring(rows: &[Row]) -> Vec<Recurring> {
    let Some(latest) = rows.iter().map(|row| row.month).max() else {
        return Vec::new();
    };
    let mut found = Vec::new();
    for ((shop, yen), months) in group_months(rows) {
        let Some(&last) = months.last() else { continue };
        let run = count_run(&months, last);
        // 最後の月の支払いがまだのこともあるので、1つ前の月まであれば続いているとみなす
        if run >= MIN_MONTHS && last >= latest.previous() {
            found.push(Recurring {
                shop: shop.to_string(),
                yen,
                months: run,
            });
        }
    }
    found.sort_by_key(|item| Reverse(item.yen));
    found
}

/// 店と金額の組ごとに、支払いがあった月を集める
fn group_months(rows: &[Row]) -> BTreeMap<(&str, i64), BTreeSet<Month>> {
    let mut groups: BTreeMap<_, BTreeSet<_>> = BTreeMap::new();
    for row in rows.iter().filter(|row| row.yen > 0) {
        groups
            .entry((row.shop.as_str(), row.yen))
            .or_default()
            .insert(row.month);
    }
    groups
}

/// lastの月からさかのぼって、間を空けずに続く月の数を数える
fn count_run(months: &BTreeSet<Month>, last: Month) -> usize {
    let mut run = 0;
    let mut month = last;
    while months.contains(&month) {
        run += 1;
        month = month.previous();
    }
    run
}
