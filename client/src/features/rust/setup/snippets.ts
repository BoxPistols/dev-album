// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

export const SOURCES = {
  // 演習: 値上げした額に書き換える
  fixRaise: `fn main() {
    let yen = 990;
    println!("1年で{}円", yen * 12);
    yen = 1290;
    println!("1年で{}円", yen * 12);
}`,
  fixRaiseMut: `fn main() {
    let mut yen = 990;
    println!("1年で{}円", yen * 12);
    yen = 1290;
    println!("1年で{}円", yen * 12);
}`,
  fixRaiseLet: `fn main() {
    let yen = 990;
    println!("1年で{}円", yen * 12);
    let yen = 1290;
    println!("1年で{}円", yen * 12);
}`,
  fixRaiseConst: `fn main() {
    const yen: i64 = 990;
    println!("1年で{}円", yen * 12);
    yen = 1290;
    println!("1年で{}円", yen * 12);
}`,
};
