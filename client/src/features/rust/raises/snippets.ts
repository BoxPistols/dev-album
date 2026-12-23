// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

const raise = ({ type = "i64", from = "&prices", star = "" }) => {
  const field = (name: string) => (star ? `${name}: ${star}${name}` : name);
  return `struct Raise {
    before: ${type},
    after: ${type},
}

fn main() {
    // 動画見放題に払った金額
    let prices = vec![990, 1290];
    let mut found = Vec::new();
    for before in ${from} {
        for after in ${from} {
            if after > before {
                found.push(Raise {
                    ${field("before")},
                    ${field("after")},
                });
            }
        }
    }
    for Raise { before, after } in found {
        println!("{before}円から{after}円");
    }
}`;
};

export const SOURCES = {
  // 演習: 借りた数から、値を取り出す
  fixRaise: raise({}),
  fixRaiseStar: raise({ star: "*" }),
  fixRaiseMove: raise({ from: "prices" }),
  fixRaiseRef: raise({ type: "&i64" }),
};
