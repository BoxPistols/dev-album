mod csv;

use std::error::Error;
use std::{env, fs, io, process};

use encoding_rs::SHIFT_JIS;

fn main() {
    if let Err(error) = run() {
        eprintln!("{error}");
        process::exit(1);
    }
}

fn run() -> Result<(), Box<dyn Error>> {
    let paths: Vec<String> = env::args().skip(1).collect();
    if paths.is_empty() {
        return Err("使い方: cargo run -- 明細のファイル".into());
    }
    for path in &paths {
        println!("{path}");
        let statement = csv::parse(&read_text(path)?)?;
        show(&statement);
    }
    Ok(())
}

/// ファイルを読む。UTF-8でなければ、Shift_JISとして読む
fn read_text(path: &str) -> Result<String, io::Error> {
    let bytes = fs::read(path)?;
    if let Ok(text) = str::from_utf8(&bytes) {
        return Ok(text.to_string());
    }
    let (text, _, _) = SHIFT_JIS.decode(&bytes);
    Ok(text.into_owned())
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
