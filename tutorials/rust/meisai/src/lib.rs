//! カードの明細（CSV）を読み、月ごとの合計と、毎月続いている支払いを見つける。

mod csv;
mod json;
mod summary;
mod wasm;

pub use csv::{ParseError, Row, parse};
pub use summary::{Recurring, Total, find_recurring, total_by_month, total_by_shop};

/// 明細を読んで、画面に出す結果をJSONで返す
pub fn analyze(text: &str) -> String {
    match parse(text) {
        Ok((rows, skipped)) => {
            // どの集計もrowsを借りるだけなので、同じ明細を続けて使える
            let months = total_by_month(&rows);
            let shops = total_by_shop(&rows);
            let recurring = find_recurring(&rows);
            json::report(&rows, &skipped, &months, &shops, &recurring)
        }
        Err(error) => json::failure(&error),
    }
}
