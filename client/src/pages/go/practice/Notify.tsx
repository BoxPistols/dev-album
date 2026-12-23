import { BellOff, MonitorCog, RefreshCw } from "lucide-react";
import Quiz from "@/components/Quiz";
import Terminal from "@/features/course/ui/Terminal";
import {
  Bullets,
  Code,
  IconItem,
  Section,
  WriteCode,
} from "@/features/course/ui/parts";
import { excerpt, goItem } from "@/features/go/core/go-source";
import WatchLab from "@/features/go/notify/WatchLab";
import { RUNS } from "@/features/go/notify/data";
import Compare from "@/features/go/ui/Compare";
import FinishedApp from "@/features/go/ui/FinishedApp";
import GoPage from "@/features/go/ui/GoPage";
import StepFiles from "@/features/go/ui/StepFiles";
import appSource from "@tutorials/go/step-15-notify/app.go?raw";
import mainSource from "@tutorials/go/step-15-notify/main.go?raw";
import htmlSource from "@tutorials/go/step-15-notify/web/index.html?raw";
import jsSource from "@tutorials/go/step-15-notify/web/main.js?raw";

const PAIRS = [
  {
    ts: "setInterval(check, 30 * 60 * 1000);",
    go: "ticker := time.NewTicker(30 * time.Minute)\nfor range ticker.C { check() }",
  },
  {
    ts: "await Promise.race([timer, stopped]);",
    go: "select {\ncase <-ticker.C:\ncase <-ctx.Done():\n}",
  },
  {
    ts: 'process.on("SIGINT", stop);',
    go: "signal.NotifyContext(ctx, os.Interrupt)",
  },
];

export default function Notify() {
  return (
    <GoPage
      path="/go/practice/notify"
      title="新しい記事を通知で知らせる"
      lead="ボタンを押さなくても、決めた間隔で確かめて、記事が増えたらブラウザの通知で知らせます。開いたままにしておけば、見に行かなくて済みます。"
      goal={{
        before: "ボタンを押したときだけ確かめる",
        after: "30分ごとに確かめて、増えたら通知が出る",
      }}
    >
      <Section title="決めた間隔で確かめる">
        <WatchLab />
        <WriteCode
          file="app.go"
          action="最後に足す"
          code={goItem(appSource, "func (a *App) watch")}
        />
        <Bullets>
          <li>
            <Code>time.NewTicker</Code>は、決めた間隔ごとに、
            <Code>ticker.C</Code>というチャネルへ時刻を送ります。
          </li>
          <li>
            <Code>select</Code>
            は、いくつかのチャネルを同時に待ち、先に届いたほうへ進みます。
          </li>
        </Bullets>
      </Section>

      <Section title="間隔を選べるようにして、きれいに止める">
        <WriteCode
          file="main.go"
          action="全体を書き換える"
          code={mainSource.trimEnd()}
        />
        <Bullets>
          <li>
            <Code>flag.Duration</Code>は、<Code>-every 10s</Code>や
            <Code>-every 1h</Code>
            のような書き方を読みます。何も付けなければ、30分です。
          </li>
          <li>
            相手のサイトに何度も取りに行かないように、10秒より短い間隔は断ります。10秒は、練習用のサイトで試すための長さです。
          </li>
          <li>
            <Code>signal.NotifyContext</Code>は、<Code>Ctrl+C</Code>
            を押すと<Code>ctx</Code>
            に合図を送ります。確かめている途中の通信も、取り消されます。
          </li>
          <li>
            <Code>server.Shutdown</Code>
            は、返している途中のものを返し終えるまで待ちます。待つ間に取りに行っている通信は、
            <Code>BaseContext</Code>で渡した<Code>ctx</Code>
            が取り消すので、すぐに終わります。
          </li>
        </Bullets>
      </Section>

      <Section title="ブラウザの通知を出す">
        <p>
          通知を出すには、使う人の許可が要ります。画面にボタンを足し、押したときに許可を求めます。
        </p>
        <WriteCode
          file="web/index.html"
          action="「いま確かめる」のボタンの下に足す"
          code={excerpt(htmlSource, 'id="notify"', 'id="notify"')}
        />
        <WriteCode
          file="web/main.js"
          action="「開いてあるサイトのURL」の行から下を、全部置き換える"
          code={jsSource
            .slice(jsSource.indexOf("/** 開いてあるサイトのURL"))
            .trimEnd()}
          scroll
        />
        <Bullets>
          <li>
            画面は、10秒ごとに一覧を受け取り直します。受け取るのは、このPCで動くGoからなので、相手のサイトには行きません。
          </li>
          <li>
            <Code>known</Code>
            は、前に並べた新しい記事です。そこに無い記事が来たときだけ、通知を出します。
          </li>
          <li>
            タブの名前にも、新しい記事の数を出します。通知を許可しなくても、増えたことが分かります。
          </li>
        </Bullets>
        <FinishedApp
          title="通知を試す"
          hint="PCのブラウザで試します。「知らせを受け取る」を押して許可し、練習用のサイトの「記事を出す」、「いま確かめる」の順に押します。このサイトの通知の許可は、ブラウザの設定から取り消せます。"
        />
      </Section>

      <Section title="動かす">
        <p>10秒ごとに確かめる設定で動かします。</p>
        <Terminal run={RUNS.watch} />
        <p>
          画面を開いて「知らせを受け取る」を押し、練習用のサイトで記事を足します。しばらくすると、通知が出ます。
        </p>
        <p>通知が出ないときは、次の3つを確かめます。</p>
        <ul className="space-y-3">
          <IconItem icon={BellOff} title="ブラウザで許可しているか">
            アドレスの左のアイコンから、通知の設定を見られます。
          </IconItem>
          <IconItem icon={MonitorCog} title="OSで止めていないか">
            Macの「集中モード」や、Windowsの「応答不可」の間は、通知が出ません。OSの設定で、ブラウザの通知が切れていることもあります。
          </IconItem>
          <IconItem icon={RefreshCw} title="画面を開いたままか">
            通知を出すのは、ブラウザの画面です。タブを閉じると出ません。
          </IconItem>
        </ul>
      </Section>

      <Section title="TypeScriptと並べる">
        <Compare pairs={PAIRS} />
      </Section>

      <Quiz
        question="確かめるのに40秒かかるとき、-every 30sで動かすと、どうなる？"
        options={[
          { label: "同じサイトを、2つ同時に確かめ始める" },
          {
            label: "確かめ終わってから、続けて次を確かめる",
            correct: true,
          },
          { label: "途中で打ち切って、次を始める" },
        ]}
        explanation="確かめるのと、時間を待つのは、同じforの中で順番に動きます。確かめている間に届いた時刻は1つだけ残り、selectに来たときに、すぐ次へ進みます。重なって動くことはありません。"
      />

      <StepFiles step="step-15-notify" />
    </GoPage>
  );
}
