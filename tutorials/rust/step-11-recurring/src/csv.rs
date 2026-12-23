use std::error::Error;
use std::fmt;

/// 明細の1行
#[derive(Debug)]
pub struct Row {
    pub month: Month,
    pub shop: String,
    pub yen: i64,
}

/// 年と月
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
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

    /// 1つ前の月
    pub fn previous(self) -> Month {
        Month {
            year: self.year,
            month: self.month - 1,
        }
    }
}

/// 明細を読めなかった理由
#[derive(Debug)]
pub enum ParseError {
    Empty,
    /// 見出しに必要な列が無い。どの列かを一緒に持つ
    MissingColumn(&'static str),
}

impl fmt::Display for ParseError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            ParseError::Empty => write!(f, "明細が空です"),
            ParseError::MissingColumn(name) => write!(f, "「{name}」の列が見つかりません"),
        }
    }
}

impl Error for ParseError {}

/// 明細を読んだ結果
#[derive(Debug)]
pub struct Statement {
    pub rows: Vec<Row>,
    /// 読めずに飛ばした行の番号
    pub skipped: Vec<usize>,
}

/// 日付・店名・金額が、それぞれ何番目の列にあるか
struct Columns {
    date: usize,
    shop: usize,
    yen: usize,
}

const DATE: &[&str] = &["日付", "利用日", "取引日", "年月日"];
const SHOP: &[&str] = &[
    "店名",
    "利用先",
    "利用店",
    "利用場所",
    "利用箇所",
    "内容",
    "摘要",
];
const YEN: &[&str] = &["金額", "利用額"];

/// 明細を読む。日付の列がある最初の行を見出しとし、その下を1行ずつ読む
pub fn parse(text: &str) -> Result<Statement, ParseError> {
    if text.trim().is_empty() {
        return Err(ParseError::Empty);
    }
    let lines: Vec<&str> = text.lines().collect();
    let header = lines
        .iter()
        .position(|line| DATE.iter().any(|name| line.contains(name)))
        .ok_or(ParseError::MissingColumn("日付"))?;
    let columns = find_columns(&split_line(lines[header]))?;

    let mut rows = Vec::new();
    let mut skipped = Vec::new();
    for (index, line) in lines.iter().enumerate().skip(header + 1) {
        if line.trim().is_empty() {
            continue;
        }
        match read_row(&split_line(line), &columns) {
            Some(row) => rows.push(row),
            None => skipped.push(index + 1),
        }
    }
    Ok(Statement { rows, skipped })
}

/// 見出しから、必要な列の位置を探す
fn find_columns(header: &[String]) -> Result<Columns, ParseError> {
    Ok(Columns {
        date: find_column(header, DATE).ok_or(ParseError::MissingColumn("日付"))?,
        shop: find_column(header, SHOP).ok_or(ParseError::MissingColumn("店名"))?,
        yen: find_column(header, YEN).ok_or(ParseError::MissingColumn("金額"))?,
    })
}

/// namesのどれかを含む列が、何番目にあるか
fn find_column(header: &[String], names: &[&str]) -> Option<usize> {
    header
        .iter()
        .position(|cell| names.iter().any(|name| cell.contains(name)))
}

/// 分けた文字列から、明細の1行を作る。読めない値があればNoneを返す
fn read_row(cells: &[String], columns: &Columns) -> Option<Row> {
    let shop = cells.get(columns.shop)?.trim();
    if shop.is_empty() {
        return None;
    }
    Some(Row {
        month: read_month(cells.get(columns.date)?)?,
        shop: shop.to_string(),
        yen: read_yen(cells.get(columns.yen)?)?,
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
