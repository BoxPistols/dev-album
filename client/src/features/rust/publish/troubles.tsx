import Terminal from "@/features/course/ui/Terminal";
import type { Trouble } from "@/features/course/ui/Troubles";
import { Code, PageLink } from "@/features/course/ui/parts";

/** Gitの記録を消したあとに打つ */
const RESTART = `git init
git add .`;

/** コミットする前に気づくこと */
export const COMMIT_TROUBLES: readonly Trouble[] = [
  {
    symptom: "自分の明細の名前が出た",
    fix: (
      <>
        <p>
          ファイルを消しても、前にコミットした分は履歴に残り、GitHubへ一緒に送られます。明細がフォルダに残っていれば外へ移し、Gitの記録を消して、作り直します。それまでの履歴は無くなります。
        </p>
        <p>
          Macでは、<Code>meisai</Code>
          のフォルダで、次の3つを打ちます。
        </p>
        <Terminal run={{ cmd: `rm -rf .git\n${RESTART}` }} />
        <p>Windowsでは、1つ目だけが違います。</p>
        <Terminal
          run={{ cmd: `Remove-Item -Recurse -Force .git\n${RESTART}` }}
        />
        <p>
          そのあと、1つ目の確認に戻ります。<Code>git config user.email</Code>
          で登録したアドレスも消えるので、もう一度登録します。もうGitHubへ送ってあるときは、GitHubのリポジトリも消して、作り直します。
        </p>
      </>
    ),
  },
  {
    symptom: "Windowsで「LF will be replaced by CRLF」と出る",
    fix: (
      <p>
        改行の書き方を、Windowsに合わせてそろえるという知らせです。ファイルは正しく入っているので、そのまま進めます。
      </p>
    ),
  },
  {
    symptom: "コミットに付くメールアドレスを、公開したくない",
    fix: (
      <>
        <p>
          GitHubの設定の<Code>Emails</Code>
          で、メールアドレスを公開しない設定を選ぶと、代わりに使えるアドレスが表示されます。
          <Code>git config user.email</Code>
          のあとにそのアドレスを書いて登録してから、コミットします。
        </p>
        <p>
          もうコミットしたときは、登録してから
          <Code>git commit --amend --reset-author --no-edit</Code>
          を打つと、最後のコミットに付け直せます。それより前にもコミットしていれば、「自分の明細の名前が出た」と同じように記録を消して作り直し、アドレスをもう一度登録してから、コミットします。
        </p>
      </>
    ),
  },
];

/** GitHubへ送るときに出る文 */
export const PUSH_TROUBLES: readonly Trouble[] = [
  {
    symptom: "「src refspec main does not match any」と出る",
    fix: (
      <p>
        コミットがまだ無いか、ブランチの名前が<Code>main</Code>
        になっていません。上の<Code>git commit</Code>
        のコマンドを、もう一度打ちます。「Please tell me who you are」と出たら、
        <PageLink href="/git/github/setup">Gitローカル設定</PageLink>
        のページで名前とメールアドレスを登録してから、打ち直します。そのあと、
        <Code>git branch -M main</Code>と<Code>git push -u origin main</Code>
        を打ちます。
      </p>
    ),
  },
  {
    symptom: "「Permission denied (publickey)」と出る",
    fix: (
      <p>
        鍵がGitHubに登録されていません。
        <PageLink href="/git/github/setup">Gitローカル設定</PageLink>
        のページで登録します。GitHub
        CLIなどでサインインしてあるなら、上の図でHTTPSを選びます。
      </p>
    ),
  },
  {
    symptom: "「remote origin already exists」と出る",
    fix: (
      <p>
        送り先は登録してあります。書き換えるときは、
        <Code>git remote add</Code>の代わりに
        <Code>git remote set-url</Code>を使います。
      </p>
    ),
  },
  {
    symptom: "「[rejected]」と「(fetch first)」が出る",
    fix: (
      <p>
        リポジトリを作るときにREADMEなどを足すと、GitHubの側に先に中身が入ります。何も足さないリポジトリを、別の名前で作り直します。
      </p>
    ),
  },
];

/** 公開した画面を開いたときに起きること */
export const OPEN_TROUBLES: readonly Trouble[] = [
  {
    symptom: "「404」と出る",
    fix: (
      <p>
        公開を待っているか、公開するフォルダが<Code>/docs</Code>
        になっていません。<Code>Settings</Code>の<Code>Pages</Code>
        で確かめます。無料のプランでは、リポジトリを非公開に変えたときも、公開が止まります。
      </p>
    ),
  },
  {
    symptom: "「準備しています」のまま変わらない",
    fix: (
      <p>
        <Code>git ls-files docs/pkg</Code>で何も出なければ、
        <Code>docs/pkg</Code>が送られていません。
        <Code>docs/pkg/.gitignore</Code>を消して、<Code>git add .</Code>
        からもう一度送ります。
      </p>
    ),
  },
  {
    symptom: "直して送ったのに、前の画面のまま",
    fix: (
      <p>
        反映にも、10分ほどかかることがあります。待ってから、ブラウザで再読み込みします。
      </p>
    ),
  },
];
