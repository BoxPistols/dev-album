mod csv;

fn main() {
    let text = include_str!("../sample.csv");
    match csv::parse(text) {
        Ok(statement) => show(&statement),
        Err(error) => println!("{error}"),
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
