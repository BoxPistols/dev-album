// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

/** 図（ParseLab）の動きを、実物のparseと比べるための文字列 */
export const PARSE_CASES = [
  "1290",
  "09",
  "-1290",
  "1,290",
  "255",
  "256",
  "65536",
  "9223372036854775808",
  "-9223372036854775809",
  "",
  "+5",
  " 1290",
  "1290 ",
  "１２９０",
];

/** labelの受け取り方と、Monthに付ける印を変えて並べる */
const labels = (derive: string, self: string) => `${derive}struct Month {
    year: u16,
    month: u8,
}

impl Month {
    fn label(${self}) -> String {
        format!("{}-{:02}", self.year, self.month)
    }
}

struct Row {
    month: Month,
    yen: i64,
}

fn main() {
    let month = Month { year: 2026, month: 9 };
    let rows = vec![Row { month, yen: 1290 }];
    for row in &rows {
        println!("{} {}円", row.month.label(), row.yen);
    }
}`;

export const SOURCES = {
  parse: `fn main() {
    println!("{} {}", u8::MIN, u8::MAX);
    println!("{} {}", u16::MIN, u16::MAX);
    println!("{} {}", i64::MIN, i64::MAX);
    for text in ${JSON.stringify(PARSE_CASES)} {
        println!("{:?}", text.parse::<u8>());
        println!("{:?}", text.parse::<u16>());
        println!("{:?}", text.parse::<i64>());
    }
}`,
  fixLabel: labels("", "self"),
  fixLabelClone: labels("#[derive(Clone)]\n", "self"),
  fixLabelCopy: labels("#[derive(Clone, Copy)]\n", "self"),
  fixLabelBorrow: labels("", "&self"),
};
