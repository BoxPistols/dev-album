import { BellRing, FolderHeart, Search, Smartphone } from "lucide-react";
import Quiz from "@/components/Quiz";
import FixLab from "@/features/course/ui/FixLab";
import Terminal from "@/features/course/ui/Terminal";
import {
  Bullets,
  Code,
  IconItem,
  Section,
  WriteCode,
} from "@/features/course/ui/parts";
import { excerpt } from "@/features/go/core/go-source";
import DiscoverLab from "@/features/go/discover/DiscoverLab";
import { FIXES, RUNS } from "@/features/go/discover/data";
import GoPage from "@/features/go/ui/GoPage";
import StepFiles from "@/features/go/ui/StepFiles";
import appSource from "@tutorials/go/koshin/app.go?raw";
import discoverSource from "@tutorials/go/koshin/discover.go?raw";
import discoverTest from "@tutorials/go/koshin/discover_test.go?raw";
import errorsSource from "@tutorials/go/koshin/errors.go?raw";

export default function Discover() {
  return (
    <GoPage
      path="/go/practice/discover"
      title="サイトのURLから、フィードを見つける"
      lead="いまは、フィードのURLを自分で探して入れています。サイトのURLを入れるだけで足せるようにして、更新チェッカーを仕上げます。"
      goal={{
        before: "ページのソースから、フィードのURLを探して入れる",
        after: "いつも見ているページのURLを、そのまま入れる",
      }}
    >
      <Section title="どこを探すか">
        <p>
          フィードの場所を、ページの中に書いておく決まりがあります。ブラウザやアプリは、それを読んでフィードを見つけます。
        </p>
        <DiscoverLab />
        <p>
          ふつうのページには、フィードへのリンクが2つ以上あることもあります。このアプリは、上から順に試して、最初に読めたものを使います。
        </p>
      </Section>

      <Section title="探すコードを書く">
        <WriteCode
          file="discover.go"
          action="新しいファイル"
          code={discoverSource.trimEnd()}
        />
        <Bullets>
          <li>
            <Code>regexp.MustCompile</Code>
            は、正規表現を用意します。書き方が間違っていれば、動かしてすぐに止まります。
          </li>
          <li>
            取ってきたページは、フィードとして読むのと、リンクを探すのとで、2回使います。
            <Code>io.ReadAll</Code>で、いったん全部を受け取ります。
          </li>
          <li>
            探すのは、全部で10秒までです。<Code>add</Code>
            で決めた時間が、ここでの通信にも効きます。
          </li>
          <li>
            <Code>html.UnescapeString</Code>
            は、URLの中の<Code>&amp;amp;</Code>を<Code>&amp;</Code>
            に戻します。
          </li>
        </Bullets>
        <p>
          HTMLを正しく全部読むには、専用の部品が要ります。ここで欲しいのは
          <Code>&lt;link&gt;</Code>
          の中の2つの値だけなので、正規表現で済ませます。
        </p>
      </Section>

      <FixLab fix={FIXES.escape} />

      <Section title="アプリにつなぐ">
        <WriteCode
          file="app.go"
          action="addの中の、fetchFeedの行を置き換える"
          code={excerpt(
            appSource,
            "discover(ctx, address)",
            "discover(ctx, address)",
          )}
        />
        <WriteCode
          file="errors.go"
          action="var ( … )の最後に足す"
          code={excerpt(errorsSource, "errNoFeed", "errNoFeed")}
        />
        <WriteCode
          file="discover_test.go"
          action="新しいファイル"
          code={discoverTest.trimEnd()}
        />
        <Terminal run={RUNS.test} />
      </Section>

      <Section title="使ってみる">
        <p>
          <Code>go run . -dir .</Code>
          で動かし、画面の「サイトのURL」に、練習用のページの
          <Code>http://localhost:9000/cafe</Code>
          を入れます。お気に入りに、もうこのサイトのフィードが入っていれば、「もう入っています」と出ます。先に外してから試します。
        </p>
        <p>
          うまくいったら、いつも見ているサイトのURLを入れてみます。フィードが見つからないサイトは、配っていないか、別の場所に置いています。
        </p>
        <p>
          自動で動かしているなら、止めてから、<Code>go install</Code>
          をやり直します。
        </p>
      </Section>

      <Section title="自分に合わせて育てる">
        <p>
          更新チェッカーは、これで完成です。毎日使っていると、足りないところが見えてきます。いまのコードに足しやすいものを挙げます。
        </p>
        <ul className="space-y-3">
          <IconItem icon={Search} title="気になる言葉の記事だけを知らせる">
            <p>
              <Code>update</Code>で未読にする前に、題名に
              <Code>strings.Contains</Code>
              で探した言葉があるかを確かめます。
            </p>
          </IconItem>
          <IconItem icon={FolderHeart} title="あとで読む記事を残す">
            <p>
              <Code>Item</Code>に印を1つ足し、<Code>markRead</Code>
              と同じ形で、付けたり外したりする関数を作ります。
            </p>
          </IconItem>
          <IconItem
            icon={BellRing}
            title="サイトごとに、知らせるかどうかを選ぶ"
          >
            <p>
              <Code>Site</Code>に印を足します。<Code>sites.txt</Code>
              の書き方も決め直すので、<Code>parseSite</Code>
              のテストから始めます。
            </p>
          </IconItem>
          <IconItem icon={Smartphone} title="スマホからも見る">
            <p>
              家のほかの機器から開けるようにすると、同じネットワークの人なら誰でも操作できます。
              <Code>onlyLocal</Code>を外す前に、合言葉などで守る方法を決めます。
            </p>
          </IconItem>
        </ul>
      </Section>

      <Quiz
        question="フィードが無いページを1つ足そうとすると、サイトには何回取りに行く？"
        options={[
          { label: "1回" },
          { label: "7回", correct: true },
          { label: "見つかるまで、何度でも" },
        ]}
        explanation="入れたURLへ1回、ページにリンクが無ければ、よく使われる6つの場所へ1回ずつです。順番に取りに行き、見つからなければ、そこで終わります。"
      />

      <StepFiles step="koshin" />
    </GoPage>
  );
}
