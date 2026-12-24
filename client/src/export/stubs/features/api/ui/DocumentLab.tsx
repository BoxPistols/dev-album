import InteractiveNote from "@/export/InteractiveNote";
import {
  BROKEN_DOCUMENT,
  DOCUMENT_MISSIONS,
  inspectDocument,
} from "@/features/api/openapi/documentLab";

// 欄は書き換えて使うものなので、書き出しでは、はじめの文書と、その指摘を並べる
export default function DocumentLab() {
  const result = inspectDocument(BROKEN_DOCUMENT);
  return (
    <>
      <InteractiveNote
        kind="書き換えられる仕様書"
        label="仕様書を直して、指摘を0件にする"
      />
      <pre data-lang="yaml">{BROKEN_DOCUMENT.trimEnd()}</pre>
      <p>この文書には、次の指摘があります。</p>
      <ul>
        {result.ok &&
          result.findings.map((finding) => (
            <li key={`${finding.line} ${finding.message}`}>
              {finding.line}行目: {finding.message}
            </li>
          ))}
      </ul>
      <p>やってみること:</p>
      <ul>
        {DOCUMENT_MISSIONS.map((mission) => (
          <li key={mission.id}>{mission.title}</li>
        ))}
      </ul>
    </>
  );
}
