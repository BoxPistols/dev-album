import { useState, type ReactNode } from "react";
import { ArrowRight, Check } from "lucide-react";
import {
  bytesOf,
  hex,
  readAsShiftJis,
  readAsUtf8,
  toShiftJisChars,
  type Encoding,
} from "../core/encoding";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import TextField from "@/features/course/ui/TextField";
import Verdict from "@/features/course/ui/Verdict";

const EXAMPLES = ["喫茶こもれび", "動画見放題", "Books & 珈琲"].map((name) => ({
  label: name,
  value: name,
}));

const ENCODINGS: Encoding[] = ["Shift_JIS", "UTF-8"];

/** アプリがファイルを読む2つの段階のうちの1つ */
function Reading({
  title,
  code,
  used,
  note,
  children,
}: {
  title: string;
  code: string;
  /** アプリがこの読み方の結果を使うか */
  used: boolean;
  note: ReactNode;
  children: ReactNode;
}) {
  return (
    <li
      className={`min-w-0 space-y-2 rounded-xl border bg-card p-4 ${used ? "border-primary" : "border-dashed border-muted-foreground/50"}`}
    >
      <p className="text-sm font-bold text-foreground">{title}</p>
      <code className="block break-words text-xs text-muted-foreground">
        {code}
      </code>
      {children}
      <p className="flex items-center gap-1 text-xs text-muted-foreground">
        {note}
      </p>
    </li>
  );
}

/** 店名を保存した文字コードと、アプリが読んだときの文字を見る */
export default function EncodingLab() {
  const [name, setName] = useState(EXAMPLES[0].value);
  const [encoding, setEncoding] = useState<Encoding>("Shift_JIS");

  const saved = encoding === "Shift_JIS" ? toShiftJisChars(name) : name;
  const chars = [...saved].map((char) => ({
    char,
    bytes: bytesOf(char, encoding),
  }));
  const missing = chars.find(({ bytes }) => bytes === null);
  const file = Uint8Array.from(chars.flatMap(({ bytes }) => bytes ?? []));
  const utf8 = readAsUtf8(file);
  const shiftJis = readAsShiftJis(file);
  /** アプリが使う店名 */
  const read = utf8 ?? shiftJis;

  const verdict = (text: string) =>
    text === saved ? (
      <Verdict ok>正しく読めた</Verdict>
    ) : (
      <Verdict ok={false}>別の文字になった</Verdict>
    );
  const readText = (text: string) => (
    <p className="min-h-7 break-words text-lg text-foreground">{text}</p>
  );
  const usedNote = (
    <>
      <Check size={14} aria-hidden="true" className="shrink-0 text-primary" />
      アプリは、これを店名として使う
    </>
  );

  return (
    <LabFrame
      title="保存した文字コードと、読んだ文字"
      hint="店名と、保存するときの文字コードを変えると、アプリが読んだ文字が分かります。"
    >
      <Choices items={EXAMPLES} value={name} onPick={setName} />
      <TextField label="店名" value={name} onChange={setName} />

      <Choices
        label="保存するときの文字コード"
        showLabel
        items={ENCODINGS.map((item) => ({ label: item, value: item }))}
        value={encoding}
        onPick={setEncoding}
      />

      <ul aria-label="ファイルのバイト" className="flex flex-wrap gap-2">
        {chars.map(({ char, bytes }, i) => (
          <li
            key={i}
            className="rounded-lg border border-border bg-card p-2 text-center"
          >
            <span className="block text-lg text-foreground">
              {char === " " ? "␣" : char}
            </span>
            <span className="mt-1 flex justify-center gap-0.5">
              {(bytes ?? ["無し"]).map((byte, j) => (
                <span
                  key={j}
                  className="rounded bg-muted px-1 font-mono text-xs text-muted-foreground"
                >
                  {typeof byte === "number" ? hex(byte) : byte}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>

      <div>
        <div role="status">
          {name === "" ? (
            <p className="text-sm text-muted-foreground">
              店名を入れると、読んだ文字が出ます。
            </p>
          ) : missing ? (
            <Verdict ok={false}>
              「{missing.char}」は、Shift_JISの表に無い文字です
            </Verdict>
          ) : (
            <p className="sr-only">
              {`${utf8 === null ? "Shift_JIS" : "UTF-8"}として読み、${read === saved ? "" : "別の文字になって、"}店名は「${read}」になる`}
            </p>
          )}
        </div>
        {name !== "" && !missing && (
          <ol className="grid gap-2 lg:grid-cols-2">
            <Reading
              title="1. UTF-8として読む"
              code="str::from_utf8(&bytes)"
              used={utf8 !== null}
              note={
                utf8 === null ? (
                  <>
                    <ArrowRight
                      size={14}
                      aria-hidden="true"
                      className="shrink-0 text-primary"
                    />
                    アプリは、2へ進む
                  </>
                ) : (
                  usedNote
                )
              }
            >
              {utf8 === null ? (
                <Verdict ok={false}>UTF-8の並び方に合わない</Verdict>
              ) : (
                verdict(utf8)
              )}
              {readText(utf8 ?? "Err")}
            </Reading>
            <Reading
              title="2. Shift_JISとして読む"
              code="SHIFT_JIS.decode(&bytes)"
              used={utf8 === null}
              note={
                utf8 === null
                  ? usedNote
                  : "アプリは、1で読めたので、ここまで来ない"
              }
            >
              {verdict(shiftJis)}
              {readText(shiftJis)}
            </Reading>
          </ol>
        )}
      </div>
    </LabFrame>
  );
}
