import InteractiveNote from "@/export/InteractiveNote";
import {
  SCHEMA_MISSIONS,
  USER_DATA,
  USER_SCHEMA,
  compare,
} from "@/features/api/openapi/schemaLab";

// 欄は書き換えて使うものなので、書き出しでは、はじめのスキーマとデータと、その指摘を並べる
export default function SchemaLab() {
  const result = compare(USER_SCHEMA, USER_DATA);
  return (
    <>
      <InteractiveNote
        kind="書き換えられるスキーマ"
        label="スキーマとデータを突き合わせる"
      />
      <pre data-lang="yaml">{USER_SCHEMA.trimEnd()}</pre>
      <pre data-lang="json">{USER_DATA}</pre>
      <p>このデータには、次の指摘があります。</p>
      <ul>
        {result.ok &&
          result.issues.map((issue) => (
            <li key={`${issue.path} ${issue.keyword}`}>
              <code>{issue.path}</code>の<code>{issue.keyword}</code>:{" "}
              {issue.message}
            </li>
          ))}
      </ul>
      <p>やってみること:</p>
      <ul>
        {SCHEMA_MISSIONS.map((mission) => (
          <li key={mission.id}>{mission.title}</li>
        ))}
      </ul>
    </>
  );
}
