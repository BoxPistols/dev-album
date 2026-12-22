use std::collections::{BTreeMap, BTreeSet};

use crate::csv::Row;

#[derive(Debug, Clone, PartialEq)]
pub struct Total {
    pub name: String,
    pub yen: i64,
}

/// 毎月続いている支払い
#[derive(Debug, Clone, PartialEq)]
pub struct Recurring {
    pub shop: String,
    pub yen: i64,
    pub months: usize,
}

/// 続いた月がこの数以上なら、毎月の支払いとみなす
const MIN_MONTHS: usize = 3;

pub fn total_by_month(rows: &[Row]) -> Vec<Total> {
    total_by(rows, |row| &row.month)
}

/// 金額の大きい順に並べる
pub fn total_by_shop(rows: &[Row]) -> Vec<Total> {
    let mut totals = total_by(rows, |row| &row.shop);
    totals.sort_by(|a, b| b.yen.cmp(&a.yen).then_with(|| a.name.cmp(&b.name)));
    totals
}

fn total_by(rows: &[Row], key: impl Fn(&Row) -> &str) -> Vec<Total> {
    let mut totals: BTreeMap<&str, i64> = BTreeMap::new();
    for row in rows {
        *totals.entry(key(row)).or_default() += row.yen;
    }
    totals
        .into_iter()
        .map(|(name, yen)| Total {
            name: name.to_string(),
            yen,
        })
        .collect()
}

/// 同じ店・同じ金額が、間を空けずに続いている支払いを探す
pub fn find_recurring(rows: &[Row]) -> Vec<Recurring> {
    let mut seen: BTreeMap<(&str, i64), BTreeSet<i64>> = BTreeMap::new();
    for row in rows.iter().filter(|row| row.yen > 0) {
        if let Some(month) = month_number(&row.month) {
            seen.entry((&row.shop, row.yen)).or_default().insert(month);
        }
    }
    let mut found: Vec<Recurring> = seen
        .into_iter()
        .map(|((shop, yen), months)| Recurring {
            shop: shop.to_string(),
            yen,
            months: longest_run(&months),
        })
        .filter(|item| item.months >= MIN_MONTHS)
        .collect();
    found.sort_by(|a, b| b.yen.cmp(&a.yen).then_with(|| a.shop.cmp(&b.shop)));
    found
}

/// 2026-12と2027-01が隣どうしになるよう、通し番号にする
fn month_number(month: &str) -> Option<i64> {
    let (year, month) = month.split_once('-')?;
    Some(year.parse::<i64>().ok()? * 12 + month.parse::<i64>().ok()?)
}

fn longest_run(months: &BTreeSet<i64>) -> usize {
    let mut longest = 0;
    let mut run = 0;
    let mut previous = None;
    for &month in months {
        run = if previous == Some(month - 1) {
            run + 1
        } else {
            1
        };
        longest = longest.max(run);
        previous = Some(month);
    }
    longest
}

#[cfg(test)]
mod tests {
    use super::*;

    fn row(month: &str, shop: &str, yen: i64) -> Row {
        Row {
            month: month.into(),
            shop: shop.into(),
            yen,
        }
    }

    #[test]
    fn 月と店ごとに合計する() {
        let rows = [
            row("2026-11", "喫茶", 300),
            row("2026-10", "喫茶", 500),
            row("2026-10", "書店", 1200),
            row("2026-10", "書店", -200),
        ];
        let months = total_by_month(&rows);
        assert_eq!(
            months[0],
            Total {
                name: "2026-10".into(),
                yen: 1500
            }
        );
        assert_eq!(
            months[1],
            Total {
                name: "2026-11".into(),
                yen: 300
            }
        );
        assert_eq!(
            total_by_shop(&rows)[0],
            Total {
                name: "書店".into(),
                yen: 1000
            }
        );
    }

    #[test]
    fn 年をまたいで続く支払いを見つける() {
        let rows = [
            row("2026-11", "動画", 990),
            row("2026-12", "動画", 990),
            row("2027-01", "動画", 990),
        ];
        assert_eq!(
            find_recurring(&rows),
            [Recurring {
                shop: "動画".into(),
                yen: 990,
                months: 3
            }]
        );
    }

    #[test]
    fn 間が空いた支払いと同じ月の重複は数えない() {
        let rows = [
            row("2026-08", "喫茶", 300),
            row("2026-08", "喫茶", 300),
            row("2026-10", "喫茶", 300),
            row("2026-11", "喫茶", 300),
        ];
        assert!(find_recurring(&rows).is_empty());
    }
}
