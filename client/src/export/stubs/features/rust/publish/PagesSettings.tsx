import InteractiveNote from "../../../../InteractiveNote";

// 設定を試す部品なので、書き出しでは、選ぶものを順に並べる
export default function PagesSettings() {
  return (
    <section>
      <InteractiveNote kind="操作できる図" label="GitHub Pagesの設定を試す" />
      <ol>
        <li>
          <code>Source</code>で<code>Deploy from a branch</code>を選ぶ
        </li>
        <li>
          <code>Branch</code>で<code>main</code>を、その隣で<code>/docs</code>
          を選ぶ
        </li>
        <li>
          <code>Save</code>を押す
        </li>
      </ol>
      <p>
        <code>index.html</code>は<code>docs</code>
        の中にあるので、フォルダを選び忘れると、URLを開いたときに404（ページが見つからない）になります。実際の画面は、並びや言葉が変わることがあります。
      </p>
    </section>
  );
}
