import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import LabFrame from "@/features/course/ui/LabFrame";
import { SECONDARY_BUTTON } from "@/features/course/ui/buttons";
import {
  BROKEN_DOCUMENT,
  DOCUMENT_MISSIONS,
  inspectDocument,
} from "../openapi/documentLab";
import AchievedNote from "./AchievedNote";
import CodeArea from "./CodeArea";
import FindingList from "./FindingList";
import Missions from "./Missions";
import { useAchievements } from "./useAchievements";

/** OpenAPIの文書を直すと、検証の指摘と操作の一覧がその場で変わる */
export default function DocumentLab() {
  const [source, setSource] = useState(BROKEN_DOCUMENT);
  const { achieved, latest, add } = useAchievements("openapi-document");
  const result = useMemo(() => inspectDocument(source), [source]);

  const change = (next: string) => {
    setSource(next);
    const inspected = inspectDocument(next);
    add(DOCUMENT_MISSIONS.filter((m) => m.done(inspected)).map((m) => m.id));
  };
  const findings = result.ok
    ? result.findings.map((f) => ({
        line: f.line,
        where: `${f.line}行目 ${f.where}`,
        message: f.message,
      }))
    : [
        {
          line: result.line,
          where: `${result.line}行目`,
          message: result.reason,
        },
      ];

  return (
    <LabFrame
      title="仕様書を直して、指摘を0件にする"
      hint="文書を書き換えると、すぐに検証し直します。はじめは3か所の誤りが入っています。"
    >
      <Missions missions={DOCUMENT_MISSIONS} achieved={achieved} />
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <CodeArea
          label="openapi.yaml"
          value={source}
          onChange={change}
          marked={findings.map((f) => f.line)}
          heightClass="h-96 lg:h-[34rem]"
        />
        <div className="min-w-0 space-y-3">
          <AchievedNote missions={DOCUMENT_MISSIONS} latest={latest} />
          <FindingList
            title="検証の結果"
            passed="指摘はありません"
            items={findings}
            heightClass="h-72"
          />
          <div>
            <h4 className="mb-1 text-sm font-bold text-foreground">
              この文書から読み取れる操作
            </h4>
            <ul className="h-52 space-y-2 overflow-auto rounded-xl border border-border bg-card p-3 text-sm text-foreground">
              {result.ok &&
                result.operations.map((operation) => (
                  <li key={`${operation.method} ${operation.path}`}>
                    <span className="block font-mono text-xs font-bold [overflow-wrap:anywhere]">
                      {operation.method} {operation.path}
                    </span>
                    {operation.summary || "（summaryが無い）"}
                    <span className="block text-xs text-muted-foreground">
                      返すコード: {operation.codes.join("・") || "無い"}
                    </span>
                  </li>
                ))}
              {(!result.ok || result.operations.length === 0) && (
                <li className="text-muted-foreground">
                  {result.ok
                    ? "まだ1つもありません"
                    : "文書を読めるようになると、一覧が出ます"}
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setSource(BROKEN_DOCUMENT)}
        className={SECONDARY_BUTTON}
      >
        <RotateCcw size={14} aria-hidden="true" />
        はじめの文書に戻す
      </button>
      <p className="text-xs leading-relaxed text-muted-foreground">
        この欄の検証は、OpenAPI
        3.1.0の決まりのうち、文書の骨格・パラメータ・返事・同じ文書の中の$refだけを見ています。YAMLも、入れ子・一覧・1行の[
        ]と{"{ }"}
        ・引用符・コメントの範囲だけを読みます。書いた内容は、外部に送りません。
      </p>
    </LabFrame>
  );
}
