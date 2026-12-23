import { useState } from "react";
import { Download } from "lucide-react";
import cardB from "../result/card-b.csv?raw";
import LabFrame from "../ui/LabFrame";
import Verdict from "../ui/Verdict";
import { PRIMARY_BUTTON } from "../ui/buttons";
import { bytesOf } from "./encoding";

const FILE_NAME = "card-sjis.csv";

function save() {
  const bytes = [...cardB].flatMap((char) => bytesOf(char, "Shift_JIS")!);
  const url = URL.createObjectURL(
    new Blob([Uint8Array.from(bytes)], { type: "text/csv" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = FILE_NAME;
  link.click();
  URL.revokeObjectURL(url);
}

/** Shift_JISで保存した、練習用の明細を渡す */
export default function PracticeFile() {
  const [saved, setSaved] = useState(false);
  return (
    <LabFrame
      title="練習用の明細を保存する"
      hint="前のページのcard-b.csvと同じ3件を、Shift_JISで保存したファイルです。店名や金額は架空のものです。"
    >
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={PRIMARY_BUTTON}
          onClick={() => {
            save();
            setSaved(true);
          }}
        >
          <Download size={16} aria-hidden="true" />
          {FILE_NAME}を保存
        </button>
        <div role="status">
          {saved && <Verdict ok>ダウンロードの場所に保存した</Verdict>}
        </div>
      </div>
    </LabFrame>
  );
}
