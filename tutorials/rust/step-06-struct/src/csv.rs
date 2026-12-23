/// 明細の1行
#[derive(Debug)]
pub struct Row {
    pub month: Month,
    pub shop: String,
    pub yen: i64,
}

/// 年と月
#[derive(Debug, Clone, Copy)]
pub struct Month {
    year: u16,
    month: u8,
}

impl Month {
    /// 2026-09の形の文字列にする
    pub fn label(self) -> String {
        format!("{}-{:02}", self.year, self.month)
    }
}

/// 分けた文字列から、明細の1行を作る
pub fn read_row(cells: &[String]) -> Row {
    let mut numbers = cells[0].split('/');
    Row {
        month: Month {
            year: numbers.next().unwrap().parse().unwrap(),
            month: numbers.next().unwrap().parse().unwrap(),
        },
        shop: cells[1].clone(),
        yen: cells[2].parse().unwrap(),
    }
}

/// 1行をカンマで分ける。"で囲んだカンマは区切りにしない
pub fn split_line(line: &str) -> Vec<String> {
    let mut cells = Vec::new();
    let mut cell = String::new();
    let mut quoted = false;
    for c in line.chars() {
        match c {
            '"' => quoted = !quoted,
            // takeは、cellの中身を取り出して、空の文字列に置き換える
            ',' if !quoted => cells.push(std::mem::take(&mut cell)),
            _ => cell.push(c),
        }
    }
    cells.push(cell);
    cells
}
