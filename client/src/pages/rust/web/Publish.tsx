import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { Link } from "wouter";
import Quiz from "@/components/Quiz";
import NetworkWatch from "@/features/rust/publish/NetworkWatch";
import OpenSteps from "@/features/rust/publish/OpenSteps";
import PagesSettings from "@/features/rust/publish/PagesSettings";
import PublishCheck from "@/features/rust/publish/PublishCheck";
import UrlBuilder from "@/features/rust/publish/UrlBuilder";
import { INITIAL_NAMES, siteOf } from "@/features/rust/publish/site";
import {
  COMMIT_TROUBLES,
  OPEN_TROUBLES,
  PUSH_TROUBLES,
} from "@/features/rust/publish/troubles";
import RustPage from "@/features/rust/ui/RustPage";
import Terminal from "@/features/rust/ui/Terminal";
import Troubles from "@/features/rust/ui/Troubles";
import { Code, Section, WriteCode } from "@/features/rust/ui/parts";

const IGNORE = `*.csv
!sample.csv`;

const UPDATE = `wasm-pack build --target web --out-dir docs/pkg --no-gitignore
git add .
git commit -m "集計を直す"
git push`;

const LINK = "text-primary underline underline-offset-2";

export default function Publish() {
  const [names, setNames] = useState(INITIAL_NAMES);
  const site = siteOf(names);
  return (
    <RustPage
      path="/rust/web/publish"
      title="公開する"
      lead="画面ができましたが、開けるのは自分のPCの中だけです。GitHub Pagesに置いて、自分のURLで、スマホからも使えるようにします。"
      goal={{
        before: "自分のPCの中で、画面を開く",
        after: "自分のURLで公開し、スマホからも使う",
      }}
    >
      <Section title="送る前に、中身を確かめる">
        <p>
          公開した画面は、リポジトリを非公開にしても、だれでも見られます。送ったファイルは、消しても履歴に残ります。自分の明細が入らないように、先にCSVをGitの対象から外します。
          <Code>!</Code>で始まる行は、見本だけを対象に戻します。
        </p>
        <WriteCode file=".gitignore" action="末尾に足す" code={IGNORE} />
        <p>
          <Code>git add .</Code>で、送るファイルをそろえます。
          <Code>cargo new</Code>がGitの準備もしているので、
          <Code>git init</Code>は要りません。
        </p>
        <Terminal run={{ cmd: "git add ." }} />
        <PublishCheck />
        <p>
          3つとも確かめたら、コミットします。Gitを初めて使うPCでは、先に
          <Link href="/git/github/setup" className={LINK}>
            Gitローカル設定
          </Link>
          のページで、名前とメールアドレス、GitHubへつなぐ鍵を登録します。
        </p>
        <Terminal run={{ cmd: 'git commit -m "明細アプリを作る"' }} />
        <Troubles items={COMMIT_TROUBLES} />
      </Section>

      <Section title="GitHubへ送る">
        <p>
          公開されるURLは、GitHubのユーザー名と、送り先のリポジトリの名前で決まります。名前を入れて、先に見ておきます。
        </p>
        <UrlBuilder names={names} onChange={setNames} />
        <p>
          次に、GitHubに空のリポジトリを作ります。READMEなどは足しません。無料のプランでは
          <Code>Public</Code>
          を選びます。送ったファイルも、だれでも見られるようになります。
        </p>
        <p>
          <a
            href={site.create}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 text-sm ${LINK}`}
          >
            <ExternalLink size={14} aria-hidden="true" />
            リポジトリを作る画面を開く
          </a>
        </p>
        <p>作ったら、続けて送ります。</p>
        <Terminal run={{ cmd: site.push }} />
        <Troubles items={PUSH_TROUBLES} />
      </Section>

      <Section title="公開する場所を選ぶ">
        <p>
          リポジトリの<Code>Settings</Code>を開き、左の一覧から
          <Code>Pages</Code>を選びます。先に、この図で試します。
        </p>
        <PagesSettings />
      </Section>

      <Section title="スマホで開く">
        <OpenSteps url={site.url} />
        <Troubles items={OPEN_TROUBLES} />
      </Section>

      <Section title="明細が外へ出ないことを確かめる">
        <p>
          ブラウザがGitHubから受け取るのは、画面の部品だけです。明細は、画面を開いたブラウザの中で読みます。
        </p>
        <NetworkWatch />
        <p>
          自分のURLでも確かめられます。開発者ツールの<Code>Network</Code>
          を開いてからCSVを選び、行が増えないことを見ます。家族や知り合いが使うときも同じです。画面を開いたことは、IPアドレスと一緒にGitHubに記録されます。
        </p>
      </Section>

      <Section title="直したら、もう一度送る">
        <p>
          Rustを直したときは、<Code>docs/pkg</Code>
          を作り直してから送ります。送ると、GitHub Pagesが公開し直します。
        </p>
        <Terminal run={{ cmd: UPDATE }} />
      </Section>

      <Quiz
        question="あなたが公開したアプリを、家族がスマホで開き、明細を選んだ。その明細はどこまで届く？"
        options={[
          { label: "家族のスマホのブラウザまで", correct: true },
          { label: "画面を置いているGitHubまで" },
          { label: "アプリを作った人のPCまで" },
        ]}
        explanation="GitHub Pagesは、画面の部品を配るだけです。明細を読むのも集計するのも、画面を開いたブラウザの中です。"
      />
    </RustPage>
  );
}
