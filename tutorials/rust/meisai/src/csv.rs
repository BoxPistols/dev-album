use std::fmt;

/// 明細の1行
#[derive(Debug, Clone, PartialEq)]
pub struct Row {
    /// 年と月（例: 2026-10）
    pub month: String,
    pub shop: String,
    pub yen: i64,
}

#[derive(Debug, Clone, PartialEq)]
pub enum ParseError {
    Empty,
    /// 見出しの行に、必要な列が見つからない
    MissingColumn(&'static str),
}

impl fmt::Display for ParseError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ParseError::Empty => write!(f, "明細が空です"),
            ParseError::MissingColumn(name) => {
                write!(f, "1行目に「{name}」の列が見つかりません")
            }
        }
    }
}

/// 明細を読む。読めなかった行は止めずに飛ばし、行番号を一緒に返す
pub fn parse(text: &str) -> Result<(Vec<Row>, Vec<usize>), ParseError> {
    let mut lines = text
        .trim_start_matches('\u{feff}')
        .lines()
        .enumerate()
        .filter(|(_, line)| !line.trim().is_empty());

    let (_, header) = lines.next().ok_or(ParseError::Empty)?;
    let header = split_line(header);
    let date = find_column(&header, &["日付", "利用日", "取引日"], "日付")?;
    let shop = find_column(
        &header,
        &["店名", "利用先", "利用店", "摘要", "内容"],
        "店名",
    )?;
    let yen = find_column(&header, &["金額"], "金額")?;

    let mut rows = Vec::new();
    let mut skipped = Vec::new();
    for (index, line) in lines {
        let cells = split_line(line);
        match read_row(&cells, date, shop, yen) {
            Some(row) => rows.push(row),
            None => skipped.push(index + 1),
        }
    }
    Ok((rows, skipped))
}

fn find_column(
    header: &[String],
    names: &[&str],
    label: &'static str,
) -> Result<usize, ParseError> {
    header
        .iter()
        .position(|cell| names.iter().any(|name| cell.contains(name)))
        .ok_or(ParseError::MissingColumn(label))
}

fn read_row(cells: &[String], date: usize, shop: usize, yen: usize) -> Option<Row> {
    let shop = cells.get(shop)?.trim();
    if shop.is_empty() {
        return None;
    }
    Some(Row {
        month: read_month(cells.get(date)?)?,
        shop: shop.to_string(),
        yen: read_yen(cells.get(yen)?)?,
    })
}

/// 2026/10/5、2026-10-05、2026年10月5日から、2026-10を取り出す
fn read_month(cell: &str) -> Option<String> {
    let mut parts = cell
        .split(|c: char| !c.is_ascii_digit())
        .filter(|part| !part.is_empty());
    let year: u32 = parts.next()?.parse().ok()?;
    let month: u32 = parts.next()?.parse().ok()?;
    let day: u32 = parts.next()?.parse().ok()?;
    let valid =
        (2000..=2099).contains(&year) && (1..=12).contains(&month) && (1..=31).contains(&day);
    valid.then(|| format!("{year:04}-{month:02}"))
}

/// "1,280"、"¥1,280"、"1280円"を数にする。返金のマイナスも読む
fn read_yen(cell: &str) -> Option<i64> {
    let digits: String = cell
        .trim()
        .chars()
        .filter(|c| !matches!(c, ',' | '¥' | '￥' | '円' | ' '))
        .collect();
    digits.parse().ok()
}

/// 1行をカンマで分ける。"で囲んだカンマは区切りにしない
fn split_line(line: &str) -> Vec<String> {
    let mut cells = Vec::new();
    let mut cell = String::new();
    let mut quoted = false;
    let mut chars = line.chars().peekable();
    while let Some(c) = chars.next() {
        match c {
            '"' if quoted && chars.peek() == Some(&'"') => {
                cell.push('"');
                chars.next();
            }
            '"' => quoted = !quoted,
            // takeは、cellの中身を取り出して空のStringに置き換える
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
    fn 見出しの順番と金額の書き方が違っても読める() {
        let text = "\u{feff}利用金額,ご利用日,ご利用先\r\n\"1,280\",2026/10/5,\"本, 雑誌の店\"\r\n¥300,2026年11月2日,喫茶\r\n";
        let (rows, skipped) = parse(text).unwrap();
        assert_eq!(
            rows,
            [
                Row {
                    month: "2026-10".into(),
                    shop: "本, 雑誌の店".into(),
                    yen: 1280
                },
                Row {
                    month: "2026-11".into(),
                    shop: "喫茶".into(),
                    yen: 300
                },
            ]
        );
        assert!(skipped.is_empty());
    }

    #[test]
    fn 読めない行は飛ばして行番号を返す() {
        let text = "日付,店名,金額\n2026-10-01,喫茶,300\n合計,,300\n2026-13-01,喫茶,300\n";
        let (rows, skipped) = parse(text).unwrap();
        assert_eq!(rows.len(), 1);
        assert_eq!(skipped, [3, 4]);
    }

    #[test]
    fn 列が無いときは名前を伝える() {
        assert_eq!(parse("日付,店名\n"), Err(ParseError::MissingColumn("金額")));
        assert_eq!(parse(" \n"), Err(ParseError::Empty));
    }
}
