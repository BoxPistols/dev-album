import { ClipboardCopy, Code2, FilePlus2, Search } from "lucide-react";
import Quiz from "@/components/Quiz";
import Terminal from "@/features/course/ui/Terminal";
import Troubles from "@/features/course/ui/Troubles";
import {
  Bullets,
  Code,
  NewTabLink,
  PageLink,
  Section,
  StepCards,
  WriteCode,
} from "@/features/course/ui/parts";
import { goItem, goItems } from "@/features/go/core/go-source";
import FetchPath from "@/features/go/fetch/FetchPath";
import UrlLab from "@/features/go/fetch/UrlLab";
import { PRACTICE_START, RUNS } from "@/features/go/fetch/data";
import Compare from "@/features/go/ui/Compare";
import GoPage, { PRACTICE_ID } from "@/features/go/ui/GoPage";
import StepFiles from "@/features/go/ui/StepFiles";
import errorsSource from "@tutorials/go/step-09-fetch/errors.go?raw";
import fetchSource from "@tutorials/go/step-09-fetch/fetch.go?raw";
import mainSource from "@tutorials/go/step-09-fetch/main.go?raw";
import sitesText from "@tutorials/go/step-09-fetch/sites.txt?raw";

const PAIRS = [
  {
    ts: "const resp = await fetch(url);",
    go: "resp, err := http.DefaultClient.Do(req)",
  },
  {
    ts: "if (!resp.ok) { … }",
    go: "if resp.StatusCode != http.StatusOK { … }",
  },
  { ts: "await resp.text()", go: "io.ReadAll(resp.Body)" },
  { ts: "new URL(link, base).href", go: "base.Parse(link)" },
];

const TROUBLES = [
  {
    symptom: (
      <>
        <Code>address already in use</Code>
        と出て、練習用のサイトが開かない
      </>
    ),
    fix: (
      <p>
        9000番を、もう別のプログラムが使っています。前に動かした練習用のサイトなら、そのターミナルで
        <Code>Ctrl+C</Code>を押して止めます。
      </p>
    ),
  },
  {
    symptom: "練習用のサイトをダウンロードできない",
    fix: (
      <p>
        会社などのネットワークでは、止められていることがあります。
        <NewTabLink href="https://github.com/BoxPistols/dev-album/tree/main/tutorials/go/practice">
          練習用のサイトのコード
        </NewTabLink>
        の3つのファイルを、<Code>koshin</Code>とは別のフォルダに写し、
        <Code>go run .</Code>で動かします。
      </p>
    ),
  },
  {
    symptom: "どのサイトも「サイトにつながりませんでした」と出る",
    fix: (
      <p>
        練習用のサイトが動いていません。もう1つのターミナルで動かしたままにします。
      </p>
    ),
  },
];

const FIND_STEPS = [
  {
    icon: Search,
    title: "フィードのリンクを探す",
    text: "サイトの下のほうに、「RSS」「フィード」という文字や、電波のようなアイコンが無いかを見ます。",
  },
  {
    icon: Code2,
    title: "無ければ、ページのソースを見る",
    text: (
      <>
        右クリックから「ページのソースを表示」を選び、
        <Code>application/rss+xml</Code>か<Code>application/atom+xml</Code>
        を検索します。同じ行の<Code>href</Code>がフィードのURLです。
      </>
    ),
  },
  {
    icon: ClipboardCopy,
    title: "URLをコピーする",
    text: (
      <>
        <Code>/feed</Code>のように始まっていれば、前にサイトのURLを付けて、
        <Code>https://</Code>から始まる形にします。
      </>
    ),
  },
  {
    icon: FilePlus2,
    title: "sites.txtに足す",
    text: "URLと名前を、空白で区切って1行にします。見つからないサイトは、フィードを配っていないことがあります。",
  },
];

export default function Fetch() {
  return (
    <GoPage
      path="/go/concurrency/fetch"
      title="サイトから取ってくる"
      lead="PCの中のファイルの代わりに、サイトからフィードを取ってきます。このページの終わりには、自分のお気に入りのサイトの記事が並びます。"
      goal={{
        before: "PCの中にある、練習用のフィードを読む",
        after: "本物のサイトの、新しい記事を読む",
      }}
    >
      <Section id={PRACTICE_ID} title="練習用のサイトを動かす">
        <p>
          まずは、自分のPCの中だけで動く、練習用のサイトを相手にします。ほかの人のサイトに負担をかけずに、何度でも試せます。もう1つターミナルを開いて打ち、開いたままにします。
        </p>
        <Terminal
          run={{
            cmd: "go run github.com/BoxPistols/dev-album/tutorials/go/practice@latest",
            output: PRACTICE_START,
          }}
        />
        <p>
          <Code>go run</Code>
          は、公開されているGoのプログラムを、ダウンロードして動かすこともできます。止めるときは
          <Code>Ctrl+C</Code>を押します。
        </p>
        <NewTabLink href="http://localhost:9000">
          練習用のサイトを開く（動かしている間だけ）
        </NewTabLink>
        <WriteCode
          file="sites.txt"
          action="全体を書き換える"
          code={sitesText.trimEnd()}
        />
        <p>
          4つのサイトは、返事にかかる時間が違います。<Code>samples</Code>
          フォルダは、もう使わないので消してかまいません。
        </p>
        <Troubles items={TROUBLES} />
      </Section>

      <Section title="取りに行って、うまくいかないとき">
        <p>
          通信には、ファイルを読むときには無かった失敗があります。どこで気づき、どう返すかを決めておきます。
        </p>
        <FetchPath />
      </Section>

      <Section title="取ってくるコードを書く">
        <WriteCode
          file="fetch.go"
          action="全体を書き換える"
          code={fetchSource.trimEnd()}
        />
        <Bullets>
          <li>
            <Code>get</Code>は、返事の中身（<Code>Body</Code>
            ）を読み切らずに返します。使う側が、少しずつ読んで、最後に閉じます。
          </li>
          <li>
            <Code>resp.Body</Code>は<Code>io.Reader</Code>
            なので、<Code>parseFeed</Code>は、STEP 7のまま使えます。
          </li>
          <li>
            <Code>5 &lt;&lt; 20</Code>
            は、5に1024×1024を掛けた数、つまり5MBです。
          </li>
          <li>
            <Code>User-Agent</Code>
            で、何のプログラムが来たのかを名乗ります。
          </li>
        </Bullets>
        <p>
          <Code>errors.go</Code>
          には、通信の失敗を足します。ファイルはもう読まないので、
          <Code>fs.ErrNotExist</Code>の検査は、番号の検査に置き換えます。
          <Code>import</Code>の<Code>io/fs</Code>も消します。
        </p>
        <WriteCode
          file="errors.go"
          action="var errNotFeedの行を置き換える"
          code={goItems(
            errorsSource,
            "var (",
            "type statusError",
            "func (e statusError)",
          )}
        />
        <WriteCode
          file="errors.go"
          action="reasonを置き換える"
          code={goItem(errorsSource, "func reason")}
        />
      </Section>

      <Section title="記事のURLをそろえる">
        <p>
          記事のURLを<Code>/news/1</Code>
          のように、短く書いているフィードもあります。フィードのURLをもとに、開ける形へ直します。
        </p>
        <UrlLab />
        <p>
          <Code>javascript:</Code>
          で始まるURLは、押すとコードが動きます。<Code>http</Code>と
          <Code>https</Code>だけを通します。
        </p>
      </Section>

      <Section title="動かす">
        <p>かかった時間も表示します。</p>
        <WriteCode
          file="main.go"
          action="runを置き換える"
          code={goItem(mainSource, "func run()")}
        />
        <Terminal run={RUNS.fetch} />
        <p>
          4つのサイトの記事が並びました。1つずつ順番に待つので、4つの待ち時間を足した長さになります。次のページで短くします。
        </p>
        <p>練習用のサイトを止めて動かすと、理由が出ます。</p>
        <Terminal run={RUNS.closed} />
      </Section>

      <Section id="own-sites" title="自分のお気に入りを足す">
        <StepCards steps={FIND_STEPS} />
        <p>
          サイトのURLを入れるだけでフィードが見つかるようにする方法は、
          <PageLink href="/go/practice/discover">STEP 17</PageLink>
          で作ります。
        </p>
        <p>
          相手は、ほかの人が動かしているサイトです。短い間に何度も取りに行かないようにし、利用規約で禁じられているサイトは入れません。動きを試すときは、練習用のサイトを使います。
        </p>
      </Section>

      <Section title="TypeScriptと並べる">
        <Compare pairs={PAIRS} />
        <p>
          ブラウザのJavaScriptからは、許可の無いほかのサイトの中身を読めません（CORS）。この決まりはブラウザのものなので、PCで動くGoのプログラムは、どのサイトのフィードも読めます。
        </p>
      </Section>

      <Quiz
        question="URLを1文字間違えて、サイトから404が返ってきた。Doが返すerrは？"
        options={[
          { label: "nil。返事は届いているから", correct: true },
          { label: "404と書いてあるエラー" },
          { label: "つながらなかったというエラー" },
        ]}
        explanation="404は「そのページは無い」という、サイトからの返事です。通信そのものは成功しているので、errはnilになります。fetchのresp.okと同じように、StatusCodeを自分で確かめます。"
      />

      <StepFiles step="step-09-fetch" />
    </GoPage>
  );
}
