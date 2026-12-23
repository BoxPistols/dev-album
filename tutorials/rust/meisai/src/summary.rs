use std::cmp::Reverse;
use std::collections::{BTreeMap, BTreeSet};

use serde::Serialize;

use crate::csv::{Month, Row};

/// 名前と合計額
#[derive(Debug, PartialEq, Serialize)]
pub struct Total {
    pub name: String,
    pub yen: i64,
}

/// 毎月続いている支払い
#[derive(Debug, PartialEq, Serialize)]
pub struct Recurring {
    pub shop: String,
    pub yen: i64,
    /// 続いている月の数
    pub months: usize,
}

/// 値上げ
#[derive(Debug, PartialEq, Serialize)]
pub struct Raise {
    pub shop: String,
    pub before: i64,
    pub after: i64,
    /// 金額が変わった月
    pub since: String,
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

/// 毎月続いた支払いが終わった次の月に、同じ店で、代わりに高い金額を払っているものを探す
pub fn find_raises(rows: &[Row]) -> Vec<Raise> {
    let groups = group_months(rows);
    let mut found = BTreeMap::new();
    for (&(shop, before), months) in &groups {
        let Some(&last) = months.last() else { continue };
        if count_run(months, last) < MIN_MONTHS {
            continue;
        }
        let next = rows
            .iter()
            .map(|row| row.month)
            .find(|month| month.previous() == last);
        let Some(next) = next else { continue };
        // 同じ店で、前の月には無く、次の月にある金額
        let prices: Vec<i64> = groups
            .iter()
            .filter(|(key, paid)| key.0 == shop && paid.contains(&next) && !paid.contains(&last))
            .map(|(key, _)| key.1)
            .collect();
        // 2つ以上あると、どれが代わりか分からないので、出さない
        let [after] = prices[..] else { continue };
        if after > before {
            let raise = Raise {
                shop: shop.to_string(),
                before,
                after,
                since: next.label(),
            };
            // 同じ店の支払いが、同じ月に2つ終わっていたら、高いほうと入れ替える
            found.insert((shop, next), raise);
        }
    }
    found.into_values().collect()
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

#[cfg(test)]
mod tests {
    use super::*;

    /// テスト用の行を、短く書くための関数
    fn row(year: u16, month: u8, shop: &str, yen: i64) -> Row {
        Row {
            month: Month::new(year, month).unwrap(),
            shop: shop.to_string(),
            yen,
        }
    }

    #[test]
    fn 年をまたいで続く支払いを見つける() {
        let rows = [
            row(2026, 11, "動画", 990),
            row(2026, 12, "動画", 990),
            row(2027, 1, "動画", 990),
        ];
        assert_eq!(
            find_recurring(&rows),
            [Recurring {
                shop: "動画".to_string(),
                yen: 990,
                months: 3
            }]
        );
    }

    #[test]
    fn 月と店ごとに合計する() {
        let rows = [
            row(2026, 11, "喫茶", 300),
            row(2026, 10, "喫茶", 500),
            row(2026, 10, "書店", 1200),
            row(2026, 10, "書店", -200),
        ];
        let names = |totals: Vec<Total>| -> Vec<(String, i64)> {
            totals.into_iter().map(|t| (t.name, t.yen)).collect()
        };
        assert_eq!(
            names(total_by_month(&rows)),
            [("2026-10".to_string(), 1500), ("2026-11".to_string(), 300)]
        );
        assert_eq!(
            names(total_by_shop(&rows)),
            [("書店".to_string(), 1000), ("喫茶".to_string(), 800)]
        );
    }

    #[test]
    fn 間が空いた支払いは数えない() {
        let rows = [
            row(2026, 8, "喫茶", 300),
            row(2026, 10, "喫茶", 300),
            row(2026, 10, "喫茶", 300),
            row(2026, 11, "喫茶", 300),
        ];
        assert!(find_recurring(&rows).is_empty());
    }

    #[test]
    fn 終わった支払いは出さない() {
        let mut rows = vec![
            row(2026, 6, "音楽", 980),
            row(2026, 7, "音楽", 980),
            row(2026, 8, "音楽", 980),
            row(2026, 9, "書店", 1200),
        ];
        assert_eq!(find_recurring(&rows).len(), 1);
        rows.push(row(2026, 10, "書店", 1500));
        assert!(find_recurring(&rows).is_empty());
    }

    #[test]
    fn 値上げを見つける() {
        let rows = [
            row(2026, 10, "動画", 990),
            row(2026, 11, "動画", 990),
            row(2026, 12, "動画", 990),
            row(2027, 1, "動画", 1290),
            // 同じ店の、同じ月に終わった別の契約
            row(2026, 10, "動画", 500),
            row(2026, 11, "動画", 500),
            row(2026, 12, "動画", 500),
        ];
        assert_eq!(
            find_raises(&rows),
            [Raise {
                shop: "動画".to_string(),
                before: 990,
                after: 1290,
                since: "2027-01".to_string()
            }]
        );
    }

    #[test]
    fn 値下げと続いていない支払いは値上げにしない() {
        let rows = [
            row(2026, 8, "動画", 1290),
            row(2026, 9, "動画", 1290),
            row(2026, 10, "動画", 1290),
            row(2026, 11, "動画", 990),
            row(2026, 9, "スーパー", 4000),
            row(2026, 10, "スーパー", 5000),
        ];
        assert!(find_raises(&rows).is_empty());
    }

    #[test]
    fn 買い物や別の契約を値上げと取り違えない() {
        let rows = [
            row(2026, 8, "コンビニ", 150),
            row(2026, 9, "コンビニ", 150),
            row(2026, 10, "コンビニ", 150),
            row(2026, 11, "コンビニ", 320),
            row(2026, 11, "コンビニ", 1200),
            // 2つの契約のうち、130円だけを解約した
            row(2026, 8, "アプリ", 130),
            row(2026, 9, "アプリ", 130),
            row(2026, 10, "アプリ", 130),
            row(2026, 10, "アプリ", 980),
            row(2026, 11, "アプリ", 980),
        ];
        assert!(find_raises(&rows).is_empty());
    }
}
