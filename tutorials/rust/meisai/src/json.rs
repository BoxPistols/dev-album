use std::fmt::Display;

use crate::csv::{ParseError, Row};
use crate::summary::{Recurring, Total};

pub fn report(
    rows: &[Row],
    skipped: &[usize],
    months: &[Total],
    shops: &[Total],
    recurring: &[Recurring],
) -> String {
    let recurring = array(recurring, |item| {
        format!(
            r#"{{"shop":{},"yen":{},"months":{}}}"#,
            quote(&item.shop),
            item.yen,
            item.months
        )
    });
    format!(
        r#"{{"ok":true,"count":{},"skipped":{},"months":{},"shops":{},"recurring":{}}}"#,
        rows.len(),
        array(skipped, usize::to_string),
        array(months, total),
        array(shops, total),
        recurring
    )
}

pub fn failure(error: &ParseError) -> String {
    format!(r#"{{"ok":false,"message":{}}}"#, quote(error))
}

fn total(item: &Total) -> String {
    format!(r#"{{"name":{},"yen":{}}}"#, quote(&item.name), item.yen)
}

fn array<T>(items: &[T], write: impl Fn(&T) -> String) -> String {
    let items: Vec<String> = items.iter().map(write).collect();
    format!("[{}]", items.join(","))
}

fn quote(value: impl Display) -> String {
    let mut out = String::from("\"");
    for c in value.to_string().chars() {
        match c {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            c if c.is_control() => out.push_str(&format!("\\u{:04x}", c as u32)),
            c => out.push(c),
        }
    }
    out.push('"');
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn 記号と制御文字を逃がす() {
        assert_eq!(quote("a\"b\\c\td"), r#""a\"b\\c\u0009d""#);
    }
}
