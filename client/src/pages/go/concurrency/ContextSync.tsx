import Quiz from "@/components/Quiz";
import FixLab from "@/features/course/ui/FixLab";
import Terminal from "@/features/course/ui/Terminal";
import { Bullets, Code, Section, WriteCode } from "@/features/course/ui/parts";
import { excerpt, goItem } from "@/features/go/core/go-source";
import LimitLab from "@/features/go/context-sync/LimitLab";
import { FIXES, RUNS } from "@/features/go/context-sync/data";
import Compare from "@/features/go/ui/Compare";
import GoPage from "@/features/go/ui/GoPage";
import StepFiles from "@/features/go/ui/StepFiles";
import checkSource from "@tutorials/go/step-11-context-sync/check.go?raw";
import errorsSource from "@tutorials/go/step-11-context-sync/errors.go?raw";
import fetchSource from "@tutorials/go/step-11-context-sync/fetch.go?raw";
import mainSource from "@tutorials/go/step-11-context-sync/main.go?raw";

const PAIRS = [
  {
    ts: "AbortSignal.timeout(10_000)",
    go: "context.WithTimeout(ctx, 10*time.Second)",
  },
  {
    ts: "fetch(url, { signal })",
    go: "http.NewRequestWithContext(ctx, …)",
  },
  {
    ts: "const results = await Promise.all(…);",
    go: "wg.Go(func() { results[i] = … })\nwg.Wait()",
  },
];

export default function ContextSync() {
  return (
    <GoPage
      path="/go/concurrency/context-sync"
      title="待つ時間と、同時に行く数を決める"
      lead="返事をしないサイトが1つあるだけで、いまのアプリは終わらなくなります。待つ時間に上限を付け、同時に取りに行く数も決めて、毎日動かせる形にします。"
      goal={{
        before: "返事の無いサイトがあると、いつまでも終わらない",
        after: "待つ時間を過ぎたら、理由を付けて次へ進む",
      }}
    >
      <Section title="2つの上限を決める">
        <LimitLab />
        <p>
          同時に行く数を決めておくと、お気に入りが増えても、通信が一度に集まりません。
        </p>
      </Section>

      <Section title="同時に行く数を決める">
        <WriteCode
          file="check.go"
          action="全体を書き換える"
          code={checkSource.trimEnd()}
        />
        <Bullets>
          <li>
            <Code>sync.WaitGroup</Code>は、<Code>wg.Go</Code>
            で始めた処理が全部終わるまで、<Code>wg.Wait</Code>で待ちます。
          </li>
          <li>
            結果は、<Code>results[i]</Code>
            の決まった場所に書きます。書く場所が別々なので、同時に書いても混ざりません。並ぶ順も、
            <Code>sites</Code>と同じになります。
          </li>
          <li>
            <Code>slots</Code>
            は、4つまで置けるチャネルです。5つ目は、どれかが終わって場所が空くまで、
            <Code>{"slots <- struct{}{}"}</Code>の行で待ちます。
          </li>
          <li>
            <Code>{"struct{}{}"}</Code>
            は、中身の無い値です。数えるためだけに置きます。
          </li>
        </Bullets>
      </Section>

      <Section title="待つ時間を決める">
        <p>
          <Code>context.Context</Code>
          は、「いつまで待つか」と「もうやめた」を、呼び出した先へ伝える値です。1つ目の引数として、取りに行く関数まで渡していきます。
        </p>
        <WriteCode
          file="fetch.go"
          action='importに"context"を足し、getを置き換える'
          code={goItem(fetchSource, "func get(")}
        />
        <WriteCode
          file="fetch.go"
          action="fetchFeedの、最初の2行を置き換える"
          code={excerpt(fetchSource, "func fetchFeed", "resp, err := get(ctx")}
        />
        <p>
          待つ時間は、順番が来てから計り始めます。
          <Code>slots</Code>
          で待っている間は、数えません。
        </p>
        <WriteCode
          file="errors.go"
          action='importに"context"を足し、reasonを置き換える'
          code={goItem(errorsSource, "func reason")}
        />
        <p>
          時間切れのときのエラーには、<Code>errConnect</Code>と
          <Code>context.DeadlineExceeded</Code>
          の両方が入っています。<Code>fmt.Errorf</Code>で<Code>%w</Code>
          を2つ使ったからです。時間切れのほうを、先に調べます。
        </p>
      </Section>

      <FixLab fix={FIXES.cancel} />

      <Section title="動かす">
        <WriteCode
          file="main.go"
          action='importに"context"を足し、runのforの行を置き換える'
          code={excerpt(mainSource, "range checkAll(", "range checkAll(")}
        />
        <Terminal run={RUNS.order} />
        <p>
          <Code>sites.txt</Code>の順に並びました。次に、
          <Code>sites.txt</Code>
          に、いつまでも返事をしないページを1行足します。
        </p>
        <WriteCode
          file="sites.txt"
          action="みなみ図書館の次に、1行足す。試したら消す"
          code="http://localhost:9000/silent.xml 返事の無いサイト"
        />
        <Terminal run={RUNS.silent} />
        <p>10秒で切り上げ、ほかのサイトの記事は、そのまま読めています。</p>
      </Section>

      <Section title="TypeScriptと並べる">
        <Compare pairs={PAIRS} />
      </Section>

      <Quiz
        question="同時に行く数が4つのとき、返事の無いサイトが5つあると、全部終わるまでにおよそ何秒かかる？"
        options={[
          { label: "10秒" },
          { label: "20秒", correct: true },
          { label: "50秒" },
        ]}
        explanation="4つが10秒待ってあきらめ、空いたところで5つ目が、また10秒待ちます。待つ時間は、順番が来てから計るためです。"
      />

      <StepFiles step="step-11-context-sync" />
    </GoPage>
  );
}
