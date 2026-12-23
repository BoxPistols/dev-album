// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

const compare = (derive: string, assertion: string) => `${derive}struct Total {
    name: String,
    yen: i64,
}

fn main() {
    let actual = Total {
        name: "喫茶こもれび".to_string(),
        yen: 500 + 300,
    };
    let expected = Total {
        name: "喫茶こもれび".to_string(),
        yen: 800,
    };
    ${assertion}
    println!("{}は{}円", actual.name, actual.yen);
}`;

const EQUAL = "assert_eq!(actual, expected);";

export const SOURCES = {
  // 演習: 合計どうしを比べる
  fixCompare: compare("", EQUAL),
  fixCompareEq: compare("#[derive(PartialEq)]\n", EQUAL),
  fixCompareDebug: compare("#[derive(Debug, PartialEq)]\n", EQUAL),
  fixCompareYen: compare("", "assert!(actual.yen == expected.yen);"),
};
