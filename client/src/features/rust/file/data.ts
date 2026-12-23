import { withOutputs, withResults } from "../core/records";
import { stepFiles } from "../core/step-files";
import type { Fix } from "../ui/FixLab";
import recorded from "./recorded.json";
import { RUNS as SPECS } from "./runs";
import { SOURCES } from "./snippets";

const snippets = withResults(SOURCES, recorded);
export const RUNS = withOutputs(SPECS, recorded);

export const FILES = stepFiles(
  import.meta.glob<string>("@tutorials/rust/step-09-file/**/*.{rs,toml,csv}", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
  import.meta.glob<string>(
    "@tutorials/rust/step-08-result/**/*.{rs,toml,csv}",
    {
      query: "?raw",
      import: "default",
      eager: true,
    },
  ),
);

export const FIXES = {
  errors: {
    title: "演習: 2種類の失敗を、1つの型で返す",
    broken: snippets.fixErrors,
    question: "2つの?が返す失敗は、型が違う。どう直す？",
    choices: [
      {
        snippet: snippets.fixErrorsParse,
        label: "戻り値をResult<i64, ParseIntError>にする",
        why: "今度は、もう一方のUtf8Errorが入らない。どちらか1つの型を選ぶだけでは、両方の?に合わない。",
      },
      {
        snippet: snippets.fixErrorsBox,
        label: "戻り値をResult<i64, Box<dyn Error>>にする",
        why: "Box<dyn Error>には、どちらの失敗も入る。?が、返す前に、この型へ変えてくれる。",
      },
      {
        snippet: snippets.fixErrorsUnwrap,
        label: "parse::<i64>()の後ろの?を.unwrap()にする",
        why: "型は合うが、数でない文字が来ると、そこでプログラムが止まる。呼び出し元は、理由を受け取れない。",
      },
    ],
  },
} satisfies Record<string, Fix>;
