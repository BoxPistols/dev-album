use std::error::Error;
use std::{env, fs, process};

use encoding_rs::SHIFT_JIS;
use meisai::{csv, summary};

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
    let rows = &statement.rows;
    println!("{}件を読みました", rows.len());
    if !statement.skipped.is_empty() {
        println!("読めずに飛ばした行: {:?}", statement.skipped);
    }

    println!("\n毎月続いている支払い");
    for item in summary::find_recurring(rows) {
        println!("{:>8}円 {}（{}か月）", item.yen, item.shop, item.months);
    }
    println!("\n値上げ");
    for item in summary::find_raises(rows) {
        println!(
            "{:>8}円 {}（{}に{}円から）",
            item.after, item.shop, item.since, item.before
        );
    }
    println!("\n月ごとの合計");
    for total in summary::total_by_month(rows) {
        println!("{:>8}円 {}", total.yen, total.name);
    }
    println!("\n店ごとの合計");
    for total in summary::total_by_shop(rows) {
        println!("{:>8}円 {}", total.yen, total.name);
    }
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
