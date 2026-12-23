mod csv;

fn main() {
    let text = include_str!("../sample.csv");
    for line in text.lines() {
        println!("{:?}", csv::split_line(line));
    }
}
