// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

const find = (at: string) => `/// 見出しの中で、nameの列が何番目にあるか
fn find(
    header: &[&str],
    name: &str,
) -> Result<usize, String> {
    let found = header
        .iter()
        .position(|cell| cell.contains(name));
    let at = found${at};
    Ok(at)
}

fn main() {
    match find(&["日付", "店名"], "金額") {
        Ok(at) => println!("番号{at}の列を使う"),
        Err(error) => println!("{error}"),
    }
}`;

export const SOURCES = {
  fixFind: find("?"),
  fixFindUnwrap: find(".unwrap()"),
  fixFindReason: find('\n        .ok_or("列が見つかりません")?'),
  fixFindName: find(
    '\n        .ok_or(format!("「{name}」の列が見つかりません"))?',
  ),
};
