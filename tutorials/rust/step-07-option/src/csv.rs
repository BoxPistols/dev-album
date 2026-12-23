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
    /// 年か月が範囲の外なら、Noneを返す
    pub fn new(year: u16, month: u8) -> Option<Month> {
        if (2000..=2099).contains(&year) && (1..=12).contains(&month) {
            Some(Month { year, month })
        } else {
            None
        }
    }

    /// 2026-09の形の文字列にする
    pub fn label(self) -> String {
        format!("{}-{:02}", self.year, self.month)
    }
}

/// 明細を読んだ結果
#[derive(Debug)]
pub struct Statement {
    pub rows: Vec<Row>,
    /// 読めずに飛ばした行の番号
    pub skipped: Vec<usize>,
}

/// 明細を読む。1行目は見出しなので飛ばす
pub fn parse(text: &str) -> Statement {
    let mut rows = Vec::new();
    let mut skipped = Vec::new();
    for (index, line) in text.lines().enumerate().skip(1) {
        if line.trim().is_empty() {
            continue;
        }
        match read_row(&split_line(line)) {
            Some(row) => rows.push(row),
            None => skipped.push(index + 1),
        }
    }
    Statement { rows, skipped }
}

/// 分けた文字列から、明細の1行を作る。読めない値があればNoneを返す
fn read_row(cells: &[String]) -> Option<Row> {
    let shop = cells.get(1)?.trim();
    if shop.is_empty() {
        return None;
    }
    Some(Row {
        month: read_month(cells.first()?)?,
        shop: shop.to_string(),
        yen: read_yen(cells.get(2)?)?,
    })
}

/// 2026/10/5、2026-10-05、2026年10月5日から、年と月を取り出す
fn read_month(cell: &str) -> Option<Month> {
    let mut numbers = cell.trim().split(|c: char| !c.is_ascii_digit());
    let year = numbers.next()?.parse().ok()?;
    let month = numbers.next()?.parse().ok()?;
    Month::new(year, month)
}

/// "1,280"、"¥1,280"、"1280円"を数にする。返金のマイナスも読む
fn read_yen(cell: &str) -> Option<i64> {
    let digits = cell.replace([',', '¥', '\\', '￥', '円', ' '], "");
    digits.parse().ok()
}

/// 1行をカンマで分ける。"で囲んだカンマは区切りにしない
fn split_line(line: &str) -> Vec<String> {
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
