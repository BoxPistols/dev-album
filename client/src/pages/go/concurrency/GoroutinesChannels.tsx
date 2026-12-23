import Quiz from "@/components/Quiz";
import FixLab from "@/features/course/ui/FixLab";
import Terminal from "@/features/course/ui/Terminal";
import { Bullets, Code, Section, WriteCode } from "@/features/course/ui/parts";
import { goItems } from "@/features/go/core/go-source";
import ParallelLab from "@/features/go/goroutines-channels/ParallelLab";
import { FIXES, RUNS } from "@/features/go/goroutines-channels/data";
import Compare from "@/features/go/ui/Compare";
import GoPage from "@/features/go/ui/GoPage";
import StepFiles from "@/features/go/ui/StepFiles";
import checkSource from "@tutorials/go/step-10-goroutines-channels/check.go?raw";
import mainSource from "@tutorials/go/step-10-goroutines-channels/main.go?raw";

const PAIRS = [
  {
    ts: "void fetchFeed(url);",
    go: "go fetchFeed(url)",
  },
  {
    ts: "await Promise.all(\n  sites.map((s) => fetchFeed(s.url)),\n);",
    go: "for _, s := range sites {\n\tgo func() {\n\t\tdone <- …\n\t}()\n}\nfor range sites {\n\tresult := <-done\n}",
  },
];

export default function GoroutinesChannels() {
  return (
    <GoPage
      path="/go/concurrency/goroutines-channels"
      title="同時に取りに行く"
      lead="サイトを1つずつ待つと、お気に入りが増えるほど時間がかかります。全部のサイトに同時に取りに行き、届いたものから受け取ります。"
      goal={{
        before: "4つのサイトを、1つずつ順番に待つ",
        after: "いちばん遅いサイトの分だけ待てば、全部そろう",
      }}
    >
      <Section title="待っている間に、次のサイトへ行く">
        <p>
          取りに行く時間の大部分は、返事を待っているだけの時間です。待つ間に、ほかのサイトにも取りに行けます。
        </p>
        <ParallelLab />
      </Section>

      <Section title="goとチャネルで書く">
        <WriteCode
          file="check.go"
          action="新しいファイル"
          code={checkSource.trimEnd()}
        />
        <Bullets>
          <li>
            <Code>go</Code>
            を付けて関数を呼ぶと、終わるのを待たずに、次の行へ進みます。呼んだ関数は、並んで動きます。この1つ1つの流れを、ゴルーチンと呼びます。
          </li>
          <li>
            <Code>done</Code>は、チャネルです。<Code>done &lt;- 値</Code>
            で送り、<Code>&lt;-done</Code>
            で受け取ります。受け取る側は、届くまで待ちます。
          </li>
          <li>
            2つ目の<Code>for</Code>
            は、サイトの数だけ受け取ります。全部届くまで、
            <Code>checkAll</Code>は終わりません。
          </li>
          <li>
            読めなかったサイトも、<Code>Err</Code>
            に理由を入れて送ります。送り忘れると、受け取る側が待ち続けます。
          </li>
        </Bullets>
        <p>
          <Code>go</Code>
          で呼んだ関数の戻り値は、受け取れません。結果は、チャネルのような別の道で渡します。
        </p>
      </Section>

      <FixLab fix={FIXES.deadlock} />

      <Section title="動かす">
        <p>
          <Code>main.go</Code>の表示する部分は、<Code>show</Code>
          という関数に分けます。
        </p>
        <WriteCode
          file="main.go"
          action="runを置き換えて、showを足す"
          code={goItems(mainSource, "func run()", "func show")}
        />
        <Terminal run={RUNS.parallel} />
        <p>
          かかった時間が、いちばん遅い「散歩の写真帖」の待ち時間とほぼ同じになりました。並ぶ順は、届いた順です。
          <Code>sites.txt</Code>の順とは違い、動かすたびに変わることもあります。
        </p>
      </Section>

      <Section title="TypeScriptと並べる">
        <Compare pairs={PAIRS} />
        <p>
          JavaScriptでは、待たない関数に<Code>async</Code>
          を付けて分けます。Goには、その区別がありません。ふつうの関数を、呼ぶ側が
          <Code>go</Code>で並べます。
        </p>
      </Section>

      <Quiz
        question="お気に入りを、待ち時間が0.5秒のサイト20個にした。同時に取りに行くと、およそ何秒かかる？"
        options={[
          { label: "10秒" },
          { label: "0.5秒", correct: true },
          { label: "2秒" },
        ]}
        explanation="どのサイトも同時に待ち始めるので、いちばん長い待ち時間と同じくらいで終わります。ただし、サイトが数百になると、一度に通信が集まります。次のページで、同時に行く数を決めます。"
      />

      <StepFiles step="step-10-goroutines-channels" />
    </GoPage>
  );
}
