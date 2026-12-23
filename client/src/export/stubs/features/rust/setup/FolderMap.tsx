import { PROJECT_FILES } from "@/features/rust/setup/folder";

// 図はファイルを1つずつ選んで見るものなので、書き出しでは全部の役割を並べる
export default function FolderMap() {
  return (
    <section>
      <p>
        <strong>meisaiフォルダの中身</strong>
      </p>
      <ul>
        {PROJECT_FILES.map(({ name, npm, text, madeByRun }) => (
          <li key={name}>
            <code>{name}</code>
            {npm && (
              <>
                （<code>{npm}</code>にあたる）
              </>
            )}
            : {text}
            {madeByRun && "最初のcargo runでできる。"}
          </li>
        ))}
      </ul>
    </section>
  );
}
