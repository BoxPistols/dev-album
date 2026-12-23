import Quiz from "@/components/Quiz";
import FixLab from "@/features/course/ui/FixLab";
import Terminal from "@/features/course/ui/Terminal";
import {
  Bullets,
  Code,
  NewTabLink,
  Section,
  WriteCode,
} from "@/features/course/ui/parts";
import { excerpt, goItems } from "@/features/go/core/go-source";
import RequestMap from "@/features/go/http-server/RequestMap";
import { FIXES, RUNS } from "@/features/go/http-server/data";
import Compare from "@/features/go/ui/Compare";
import FinishedApp from "@/features/go/ui/FinishedApp";
import GoPage from "@/features/go/ui/GoPage";
import StepFiles from "@/features/go/ui/StepFiles";
import appSource from "@tutorials/go/step-14-http-server/app.go?raw";
import errorsSource from "@tutorials/go/step-14-http-server/errors.go?raw";
import mainSource from "@tutorials/go/step-14-http-server/main.go?raw";
import serverSource from "@tutorials/go/step-14-http-server/server.go?raw";
import siteSource from "@tutorials/go/step-14-http-server/site.go?raw";
import storeSource from "@tutorials/go/step-14-http-server/store.go?raw";
import apiSource from "@tutorials/go/step-14-http-server/web/api.js?raw";
import htmlSource from "@tutorials/go/step-14-http-server/web/index.html?raw";
import jsSource from "@tutorials/go/step-14-http-server/web/main.js?raw";
import cssSource from "@tutorials/go/step-14-http-server/web/style.css?raw";

const PAIRS = [
  {
    ts: 'app.get("/api/sites", (req, res) => { … });',
    go: 'mux.HandleFunc("GET /api/sites", func(w http.ResponseWriter, r *http.Request) { … })',
  },
  {
    ts: "res.status(400).json(value);",
    go: "w.WriteHeader(400)\njson.NewEncoder(w).Encode(value)",
  },
  {
    ts: 'app.use(express.static("web"));',
    go: 'mux.Handle("GET /", http.FileServerFS(web))',
  },
  {
    ts: "app.listen(8321);",
    go: 'http.ListenAndServe("127.0.0.1:8321", handler)',
  },
];

export default function HttpServer() {
  return (
    <GoPage
      path="/go/practice/http-server"
      title="ブラウザで見る画面を付ける"
      lead="標準ライブラリだけで、サーバーを作れます。ターミナルで動いていた更新チェッカーを、ブラウザで開いて、ボタンで操作できるようにします。"
      goal={{
        before: "ターミナルに、新しい記事が並ぶ",
        after: "ブラウザで記事を開き、お気に入りを足したり外したりする",
      }}
    >
      <Section title="画面とGoのやり取り">
        <p>
          画面はHTMLとJavaScriptで作り、サイトを確かめるのと、覚えておくのは、Goが受け持ちます。
        </p>
        <RequestMap />
        <p>
          成功したときは、いつも最新の一覧を返します。画面は、届いた一覧を並べるだけで済みます。
        </p>
      </Section>

      <Section title="一覧を持つ型を作る">
        <p>
          サーバーは、いくつもの呼び出しを同時に受けます。確かめている間に、別のタブでサイトを外すこともできます。同じ値を同時に書き換えないように、
          <Code>sync.Mutex</Code>でロックします。
        </p>
        <WriteCode
          file="app.go"
          action="新しいファイル"
          code={appSource.trimEnd()}
        />
        <Bullets>
          <li>
            <Code>a.mu.Lock()</Code>から<Code>a.mu.Unlock()</Code>
            までは、同時に1つの処理しか通れません。
          </li>
          <li>
            <Code>check</Code>
            は、サイトの返事を待つ間、ロックを外します。待つ間も、画面で記事を読んだり、サイトを足したりできます。
          </li>
          <li>
            <Code>add</Code>も、<Code>siteTimeout</Code>
            までしか待ちません。返事の無いサイトを足そうとしても、画面が待ち続けることはありません。
          </li>
          <li>
            <Code>SiteView</Code>の中に<Code>Site</Code>
            とだけ書くと、<Code>Site</Code>
            のフィールドが、そのまま入ります。
          </li>
          <li>
            <Code>views := []SiteView{"{}"}</Code>
            と書くのは、空のときのJSONを<Code>[]</Code>
            にするためです。<Code>var views []SiteView</Code>では
            <Code>null</Code>になります。
          </li>
        </Bullets>
      </Section>

      <FixLab fix={FIXES.lock} />

      <Section title="サイトを足す・外す">
        <WriteCode
          file="site.go"
          action="全体を書き換える"
          code={siteSource.trimEnd()}
        />
        <WriteCode
          file="store.go"
          action='importに"errors"、"io/fs"、"strings"を足し、readSitesの後ろに足す'
          code={goItems(storeSource, "func appendSite", "func removeSite")}
        />
        <WriteCode
          file="errors.go"
          action="var ( … )の最後に足す"
          code={excerpt(errorsSource, "errBadURL", "errNoSite")}
        />
      </Section>

      <Section title="サーバーを書く">
        <WriteCode
          file="server.go"
          action="新しいファイル"
          code={serverSource.trimEnd()}
        />
        <Bullets>
          <li>
            <Code>"POST /api/sites"</Code>
            のように、メソッドとパスを1つの文字列で書きます。
          </li>
          <li>
            <Code>NewCrossOriginProtection</Code>
            は、ほかのサイトのページから、このサーバーのデータを書き換えられないようにします。
          </li>
          <li>
            <Code>onlyLocal</Code>と<Code>127.0.0.1</Code>
            で、このPCの中からだけ開けるようにします。
          </li>
        </Bullets>
        <WriteCode
          file="main.go"
          action="全体を書き換える"
          code={mainSource.trimEnd()}
        />
      </Section>

      <Section title="画面を書く">
        <p>
          <Code>web</Code>
          フォルダを作り、4つのファイルを置きます。ここはGoではないので、写して使えます。
        </p>
        <WriteCode
          file="web/index.html"
          action="新しいファイル"
          code={htmlSource.trimEnd()}
          scroll
        />
        <WriteCode
          file="web/api.js"
          action="新しいファイル"
          code={apiSource.trimEnd()}
        />
        <WriteCode
          file="web/main.js"
          action="新しいファイル"
          code={jsSource.trimEnd()}
          scroll
        />
        <WriteCode
          file="web/style.css"
          action="新しいファイル"
          code={cssSource.trimEnd()}
          scroll
        />
        <p>
          記事の題名は、ほかの人のサイトから届く文字です。
          <Code>innerHTML</Code>ではなく<Code>textContent</Code>
          で入れて、題名に混ざったHTMLが動かないようにします。
        </p>
      </Section>

      <Section title="動かす">
        <Terminal run={RUNS.serve} />
        <NewTabLink href="http://localhost:8321">
          更新チェッカーを開く（動かしている間だけ）
        </NewTabLink>
        <p>
          「いま確かめる」を押すと、<Code>sites.txt</Code>
          のサイトを確かめます。練習用のサイトで記事を足してから押すと、「新しい記事」に並びます。終わるときは、ターミナルで
          <Code>Ctrl+C</Code>を押します。
        </p>
        <FinishedApp
          title="見比べる: 完成した画面"
          hint="「知らせを受け取る」は、次のページで付けます。"
        />
      </Section>

      <Section title="TypeScriptと並べる">
        <p>Node.jsのExpressで書くときと並べます。</p>
        <Compare pairs={PAIRS} />
      </Section>

      <Quiz
        question="checkの中で、サイトの返事を待つ間もロックしたままにすると、何が起きる？"
        options={[
          { label: "返事が早く届く" },
          {
            label: "確かめ終わるまで、画面で記事を既読にもできない",
            correct: true,
          },
          { label: "コンパイルエラーになる" },
        ]}
        explanation="ほかの処理は、ロックが外れるまで待ちます。返事の無いサイトがあれば、10秒待たせることになります。ロックするのは、値を読み書きする短い間だけにします。"
      />

      <StepFiles step="step-14-http-server" />
    </GoPage>
  );
}
