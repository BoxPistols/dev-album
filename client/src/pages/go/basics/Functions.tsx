import Quiz from "@/components/Quiz";
import FixLab from "@/features/course/ui/FixLab";
import Terminal from "@/features/course/ui/Terminal";
import { Bullets, Code, Section, WriteCode } from "@/features/course/ui/parts";
import DeferStepper from "@/features/go/functions/DeferStepper";
import LineLab from "@/features/go/functions/LineLab";
import { FIXES, RUNS } from "@/features/go/functions/data";
import Compare from "@/features/go/ui/Compare";
import GoPage from "@/features/go/ui/GoPage";
import StepFiles from "@/features/go/ui/StepFiles";
import mainSource from "@tutorials/go/step-04-functions/main.go?raw";
import siteSource from "@tutorials/go/step-04-functions/site.go?raw";
import sitesText from "@tutorials/go/step-04-functions/sites.txt?raw";
import storeSource from "@tutorials/go/step-04-functions/store.go?raw";

const PAIRS = [
  {
    ts: "try {\n  file = await open(path);\n} catch (err) {\n  …\n}",
    go: "file, err := os.Open(path)\nif err != nil {\n\t…\n}",
  },
  { ts: "finally {\n  await file.close();\n}", go: "defer file.Close()" },
  { ts: "return [place, name];", go: "return place, name" },
  { ts: "while (scan()) { … }", go: "for scan() { … }" },
];

export default function Functions() {
  return (
    <GoPage
      path="/go/basics/functions"
      title="お気に入りを読み込む"
      lead="確かめたいサイトの一覧を、テキストファイルに書いておきます。それを1行ずつ読む関数を作り、読めなかったときは理由を表示します。"
      goal={{
        before: "コードに書いた記事の時刻を表示する",
        after: "sites.txtに書いたサイトの一覧を読む",
      }}
    >
      <Section title="お気に入りのファイルを作る">
        <p>
          <Code>koshin</Code>フォルダに、<Code>sites.txt</Code>
          を作ります。場所と名前を、空白で区切ります。この3つのファイルは、STEP
          6と7で作ります。
        </p>
        <WriteCode
          file="sites.txt"
          action="新しいファイル"
          code={sitesText.trimEnd()}
        />
      </Section>

      <Section title="1行を分ける">
        <p>メモの行や空の行もあるので、サイトの行かどうかも返します。</p>
        <LineLab />
        <WriteCode
          file="site.go"
          action="新しいファイル"
          code={siteSource.trimEnd()}
        />
        <Bullets>
          <li>
            Goの関数は、値をいくつでも返せます。<Code>ok</Code>
            は、ほかの値が使えるかどうかを表す名前として、よく使われます。
          </li>
          <li>
            戻り値の型にも名前を付けると、何が返るのかを、1行目だけで読めます。
          </li>
          <li>
            <Code>strings.Cut</Code>
            は、最初の区切りの前と後ろ、区切りがあったかどうかの、3つを返します。
          </li>
          <li>
            <Code>"\u3000"</Code>
            は、全角の空白です。日本語で打つと混ざりやすいので、半角に変えてから分けます。
          </li>
        </Bullets>
      </Section>

      <Section title="ファイルを1行ずつ読む">
        <p>
          <Code>os.Open</Code>
          は、開いたファイルと、失敗した理由の2つを返します。Goでは、失敗を例外として投げず、戻り値の最後の
          <Code>error</Code>で伝えます。失敗が無ければ、<Code>nil</Code>
          が入ります。
        </p>
        <WriteCode
          file="store.go"
          action="新しいファイル"
          code={storeSource.trimEnd()}
        />
        <Bullets>
          <li>
            <Code>for scanner.Scan()</Code>
            は、次の行がある間、くり返します。Goのくり返しは<Code>for</Code>
            だけで、<Code>while</Code>にあたる書き方も<Code>for</Code>です。
          </li>
          <li>
            <Code>if place, name, ok := …; ok</Code>
            は、受け取ってから、<Code>;</Code>
            の後ろの条件を見ます。受け取った変数は、<Code>if</Code>
            の中だけで使えます。
          </li>
          <li>
            <Code>scanner.Err()</Code>
            は、途中で読めなくなったときの理由を返します。
          </li>
        </Bullets>
      </Section>

      <Section title="閉じ忘れを防ぐ">
        <p>
          <Code>defer</Code>
          を付けた処理は、関数を抜けるときに動きます。開いた直後に書いておけば、途中で
          <Code>return</Code>が増えても、閉じ忘れません。
        </p>
        <DeferStepper />
      </Section>

      <Section title="動かす">
        <WriteCode
          file="main.go"
          action="全体を書き換える"
          code={mainSource.trimEnd()}
        />
        <Terminal run={RUNS.sites} />
        <p>
          メモの行を飛ばして、3つのサイトを読めました。ファイルの名前を
          <Code>site.txt</Code>と打ち間違えると、理由が出て止まります。
        </p>
        <Terminal run={RUNS.noFile} />
        <p>
          最後の<Code>exit status 1</Code>は、<Code>os.Exit(1)</Code>
          で失敗として終わったことを、<Code>go run</Code>
          が知らせる行です。
        </p>
      </Section>

      <Section title="TypeScriptと並べる">
        <Compare pairs={PAIRS} />
      </Section>

      <FixLab fix={FIXES.err} />

      <Quiz
        question="deferの行を、if err != nilより前に書くと、ファイルが無いときに何が起きる？"
        options={[
          { label: "開けなかったファイルを、閉じようとする", correct: true },
          { label: "ファイルが見つかるまで待つ" },
          { label: "errの確かめが動かなくなる" },
        ]}
        explanation="開けなかったときのfileには、使える値が入っていません。それを閉じる処理を予約することになります。先にerrを確かめ、開けたと分かってから予約します。"
      />

      <StepFiles step="step-04-functions" />
    </GoPage>
  );
}
