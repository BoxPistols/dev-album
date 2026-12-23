// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

const readYen = (
  error: string,
  use: string,
  parse = "text.parse::<i64>()?",
) => `${use}

/// 金額のバイトを、数にする
fn read_yen(
    bytes: &[u8],
) -> Result<i64, ${error}> {
    let text = str::from_utf8(bytes)?;
    let yen = ${parse};
    Ok(yen)
}

fn main() {
    match read_yen("合計".as_bytes()) {
        Ok(yen) => println!("{yen}円"),
        Err(error) => println!("読めない: {error}"),
    }
}`;

export const SOURCES = {
  fixErrors: readYen("Utf8Error", "use std::str::Utf8Error;"),
  fixErrorsBox: readYen("Box<dyn Error>", "use std::error::Error;"),
  fixErrorsParse: readYen("ParseIntError", "use std::num::ParseIntError;"),
  fixErrorsUnwrap: readYen(
    "Utf8Error",
    "use std::str::Utf8Error;",
    "text.parse::<i64>().unwrap()",
  ),
};
