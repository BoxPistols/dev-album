import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import LabFrame from "@/features/course/ui/LabFrame";
import { SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import {
  SCHEMA_MISSIONS,
  USER_DATA,
  USER_SCHEMA,
  compare,
} from "../openapi/schemaLab";
import AchievedNote from "./AchievedNote";
import CodeArea from "./CodeArea";
import FindingList, { type FindingItem } from "./FindingList";
import Missions from "./Missions";
import { useAchievements } from "./useAchievements";

/** スキーマとデータを書き換えて、どの決まりに引っかかるかを見る */
export default function SchemaLab() {
  const [schemaText, setSchemaText] = useState(USER_SCHEMA);
  const [dataText, setDataText] = useState(USER_DATA);
  const { achieved, latest, add } = useAchievements("openapi-schema");
  const result = useMemo(
    () => compare(schemaText, dataText),
    [schemaText, dataText],
  );

  const change = (schema: string, data: string) => {
    setSchemaText(schema);
    setDataText(data);
    const attempt = { schemaText: schema, result: compare(schema, data) };
    add(SCHEMA_MISSIONS.filter((m) => m.done(attempt)).map((m) => m.id));
  };
  const items: FindingItem[] = result.ok
    ? result.issues.map((issue) => ({
        where: `${issue.path} の ${issue.keyword}`,
        message: issue.message,
      }))
    : [
        {
          where: `${result.side === "schema" ? "スキーマ" : "データ"}の${result.line}行目`,
          message: result.reason,
        },
      ];
  const brokenLine = (side: "schema" | "data") =>
    !result.ok && result.side === side ? [result.line] : [];

  return (
    <LabFrame
      title="スキーマとデータを突き合わせる"
      hint="Userのスキーマと、APIから届いたデータを並べています。どちらを書き換えても、すぐに調べ直します。"
    >
      <Missions missions={SCHEMA_MISSIONS} achieved={achieved} />
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <CodeArea
          label="スキーマ（YAML）"
          value={schemaText}
          onChange={(next) => change(next, dataText)}
          marked={brokenLine("schema")}
          heightClass="h-80 lg:h-[30rem]"
        />
        <div className="min-w-0 space-y-3">
          <CodeArea
            label="データ（JSON）"
            value={dataText}
            onChange={(next) => change(schemaText, next)}
            marked={brokenLine("data")}
            heightClass="h-44"
          />
          <AchievedNote missions={SCHEMA_MISSIONS} latest={latest} />
          <FindingList
            title="調べた結果"
            passed="データは、スキーマの決まりに合っています"
            items={items}
            heightClass="h-64"
          />
        </div>
      </div>
      <p role="status" className="min-h-10 text-xs text-foreground sm:min-h-4">
        {result.ok &&
          result.ignored.length > 0 &&
          `スキーマの${result.ignored.join("、")}は、この欄が知らないキーワードなので無視しました。書き間違いでも、エラーにはなりません`}
      </p>
      <button
        type="button"
        onClick={() => {
          setSchemaText(USER_SCHEMA);
          setDataText(USER_DATA);
        }}
        className={SECONDARY_BUTTON}
      >
        <RotateCcw size={14} aria-hidden="true" />
        はじめの内容に戻す
      </button>
      <p className="text-xs leading-relaxed text-muted-foreground">
        この欄は、下の表と合成の節に出てくるキーワードを中心に調べます。formatも調べますが、本物の道具では調べないものもあります。書いた内容は、外部に送りません。
      </p>
    </LabFrame>
  );
}
