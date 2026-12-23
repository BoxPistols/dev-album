import { APP_FILES } from "@/features/rust/publish/app-files";
import InteractiveNote from "../../../../InteractiveNote";

// 実物の画面を動かす部品なので、書き出しでは、画面が取りに行くファイルの一覧を残す
export default function NetworkWatch() {
  return (
    <section>
      <InteractiveNote
        kind="操作できる図"
        label="明細を選んでも、通信は増えない"
      />
      <p>
        画面を開いたときに取りに行くファイルは、次のとおりです。明細を選んだあとの通信はありません。
      </p>
      <ul>
        {Object.entries(APP_FILES).map(([name, role]) => (
          <li key={name}>
            <code>{name}</code>: {role}
          </li>
        ))}
      </ul>
    </section>
  );
}
