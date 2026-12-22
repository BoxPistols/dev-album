mod csv;

use std::error::Error;
use std::{env, fs, process};

use encoding_rs::SHIFT_JIS;

fn main() {
    if let Err(error) = run() {
        eprintln!("{error}");
        process::exit(1);
    }
}

fn run() -> Result<(), Box<dyn Error>> {
    let path = env::args()
        .nth(1)
        .ok_or("使い方: cargo run -- 明細のファイル")?;
    let statement = csv::parse(&read_text(&path)?)?;
    show(&statement);
    Ok(())
}

/// ファイルを読む。UTF-8でなければ、Shift_JISとして読む
fn read_text(path: &str) -> Result<String, String> {
    let bytes = fs::read(path).map_err(|error| format!("{path}を開けません: {error}"))?;
    match String::from_utf8(bytes) {
        Ok(text) => Ok(text),
        Err(error) => {
            let (text, _, _) = SHIFT_JIS.decode(error.as_bytes());
            Ok(text.into_owned())
        }
    }
}

fn show(statement: &csv::Statement) {
    for row in &statement.rows {
        println!("{} {:>6}円 {}", row.month.label(), row.yen, row.shop);
    }
    println!("{}件で{}円", statement.rows.len(), total(&statement.rows));
    if !statement.skipped.is_empty() {
        println!("読めずに飛ばした行: {:?}", statement.skipped);
    }
}

fn total(rows: &[csv::Row]) -> i64 {
    let mut sum = 0;
    for row in rows {
        sum += row.yen;
    }
    sum
}
