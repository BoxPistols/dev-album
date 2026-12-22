mod csv;

fn main() {
    let text = include_str!("../sample.csv");
    let mut rows = Vec::new();
    // 1行目は見出しなので飛ばす
    for line in text.lines().skip(1) {
        rows.push(csv::read_row(&csv::split_line(line)));
    }
    for row in &rows {
        println!("{} {:>6}円 {}", row.month.label(), row.yen, row.shop);
    }
    println!("{}件で{}円", rows.len(), total(&rows));
}

fn total(rows: &[csv::Row]) -> i64 {
    let mut sum = 0;
    for row in rows {
        sum += row.yen;
    }
    sum
}
