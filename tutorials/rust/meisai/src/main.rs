use std::error::Error;
use std::{env, fs, io, process};

use encoding_rs::SHIFT_JIS;
use meisai::{csv, summary};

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
    let mut rows = Vec::new();
    for path in &paths {
        println!("{path}");
        let statement = csv::parse(&read_text(path)?)?;
        println!("{}件を読みました", statement.rows.len());
        if !statement.skipped.is_empty() {
            println!("読めずに飛ばした行: {:?}", statement.skipped);
        }
        rows.extend(statement.rows);
    }

    println!("\n毎月続いている支払い");
    for item in summary::find_recurring(&rows) {
        println!("{:>8}円 {}（{}か月）", item.yen, item.shop, item.months);
    }
    println!("\n値上げ");
    for item in summary::find_raises(&rows) {
        println!(
            "{:>8}円 {}（{}に{}円から）",
            item.after, item.shop, item.since, item.before
        );
    }
    println!("\n月ごとの合計");
    for total in summary::total_by_month(&rows) {
        println!("{:>8}円 {}", total.yen, total.name);
    }
    println!("\n店ごとの合計");
    for total in summary::total_by_shop(&rows) {
        println!("{:>8}円 {}", total.yen, total.name);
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
