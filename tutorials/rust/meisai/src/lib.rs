pub mod csv;
pub mod summary;

use serde::Serialize;
use wasm_bindgen::prelude::*;

use csv::Row;
use summary::{Raise, Recurring, Total};

/// 画面に出す集計の結果
#[derive(Serialize)]
struct Report {
    count: usize,
    recurring: Vec<Recurring>,
    raises: Vec<Raise>,
    months: Vec<Total>,
    shops: Vec<Total>,
}

/// 読み込んだ明細。JavaScriptからはクラスとして使う
#[wasm_bindgen]
#[derive(Default)]
pub struct Meisai {
    rows: Vec<Row>,
}

#[wasm_bindgen]
impl Meisai {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Meisai {
        Meisai::default()
    }

    /// 明細を1つ足す。読めずに飛ばした行の番号を返す
    pub fn add(&mut self, text: &str) -> Result<Vec<usize>, JsError> {
        let statement = csv::parse(text)?;
        self.rows.extend(statement.rows);
        Ok(statement.skipped)
    }

    /// 足した明細を集計し、結果をJSONの文字列で返す
    pub fn report(&self) -> Result<String, JsError> {
        let rows = &self.rows;
        let report = Report {
            count: rows.len(),
            recurring: summary::find_recurring(rows),
            raises: summary::find_raises(rows),
            months: summary::total_by_month(rows),
            shops: summary::total_by_shop(rows),
        };
        Ok(serde_json::to_string(&report)?)
    }
}
