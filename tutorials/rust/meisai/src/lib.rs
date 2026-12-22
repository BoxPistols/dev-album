pub mod csv;
pub mod summary;

use serde::Serialize;
use wasm_bindgen::prelude::*;

use csv::ParseError;
use summary::{Raise, Recurring, Total};

/// 画面に出す集計の結果
#[derive(Serialize)]
struct Report {
    count: usize,
    skipped: Vec<usize>,
    recurring: Vec<Recurring>,
    raises: Vec<Raise>,
    months: Vec<Total>,
    shops: Vec<Total>,
}

fn report(text: &str) -> Result<Report, ParseError> {
    let statement = csv::parse(text)?;
    let rows = &statement.rows;
    Ok(Report {
        count: rows.len(),
        recurring: summary::find_recurring(rows),
        raises: summary::find_raises(rows),
        months: summary::total_by_month(rows),
        shops: summary::total_by_shop(rows),
        skipped: statement.skipped,
    })
}

/// 明細を読み、集計の結果をJSONで返す
#[wasm_bindgen]
pub fn analyze(text: &str) -> Result<String, JsError> {
    Ok(serde_json::to_string(&report(text)?)?)
}
