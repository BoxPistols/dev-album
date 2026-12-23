use std::error::Error;
use std::fmt;

/// 明細の1行
#[derive(Debug, PartialEq)]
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

    /// 1つ前の月。1月の前は、前の年の12月
    pub fn previous(self) -> Month {
        if self.month == 1 {
            Month {
                year: self.year - 1,
                month: 12,
            }
        } else {
            Month {
                year: self.year,
                month: self.month - 1,
            }
        }
    }
}

/// 明細を読めなかった理由
#[derive(Debug, PartialEq)]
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
#[derive(Debug, PartialEq)]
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

/// 2026/10/5、2026-10-05、2026年10月5日、20261005、261005から、年と月を取り出す
fn read_month(cell: &str) -> Option<Month> {
    let cell = cell.trim();
    let digits_only = cell.chars().all(|c| c.is_ascii_digit());
    // 数字だけの日付は、年と月の間に区切りを入れてから読む
    let cell = match cell.len() {
        8 if digits_only => format!("{}/{}", &cell[..4], &cell[4..6]),
        6 if digits_only => format!("20{}/{}", &cell[..2], &cell[2..4]),
        _ => cell.to_string(),
    };
    let mut numbers = cell.split(|c: char| !c.is_ascii_digit());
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn 見出しの順番と書き方が違っても読める() {
        let text = "\u{feff}会員番号,1234\r\n利用金額,ご利用日,ご利用先\r\n\"1,280\",2026/10/5,\"本, 雑誌の店\"\r\n¥300,2026年11月2日,喫茶\r\n";
        let statement = parse(text).unwrap();
        assert_eq!(
            statement.rows,
            [
                Row {
                    month: Month::new(2026, 10).unwrap(),
                    shop: "本, 雑誌の店".to_string(),
                    yen: 1280,
                },
                Row {
                    month: Month::new(2026, 11).unwrap(),
                    shop: "喫茶".to_string(),
                    yen: 300,
                },
            ]
        );
        assert!(statement.skipped.is_empty());
    }

    #[test]
    fn 読めない行は飛ばして行番号を返す() {
        let text = "日付,店名,金額\n2026-10-01,喫茶,300\n合計,,300\n\n2026-13-01,喫茶,300\n";
        let statement = parse(text).unwrap();
        assert_eq!(statement.rows.len(), 1);
        assert_eq!(statement.skipped, [3, 5]);
    }

    #[test]
    fn 読めなかった理由を伝える() {
        assert_eq!(parse(" \n"), Err(ParseError::Empty));
        assert_eq!(parse("日付,店名\n"), Err(ParseError::MissingColumn("金額")));
        assert_eq!(
            ParseError::MissingColumn("金額").to_string(),
            "「金額」の列が見つかりません"
        );
    }

    #[test]
    fn 数字だけの日付も読める() {
        let october = Month::new(2026, 10);
        assert_eq!(read_month("20261005"), october);
        assert_eq!(read_month("261005"), october);
        assert_eq!(read_month("2026100"), None);
    }
}
