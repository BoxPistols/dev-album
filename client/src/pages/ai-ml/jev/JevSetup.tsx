import { KeyRound, Terminal, ShieldAlert, Wrench } from "lucide-react";
import CodeBlock from "@/components/CodeBlock";
import CodingChallenge from "@/components/CodingChallenge";
import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import StepBadge from "@/components/StepBadge";
import Quiz from "@/components/Quiz";
import ReferenceLinks from "@/components/ReferenceLinks";

/**
 * Jevの開発環境構築
 * STEP 14: Jevセクション
 * - APIキーと環境変数
 * - Node.js SDK / Python SDKの導入
 * - 最初の呼び出しと応答の確認
 * - ブラウザから呼ばない構成
 * - 環境変数と既定値の一覧、よくあるエラー
 */

export default function JevSetup() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <div className="mb-4">
          <StepBadge />
        </div>

        <h1 className="text-3xl md:text-4xl font-extrabold text-foreground mb-6">
          Jevの開発環境構築
        </h1>
        <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
          APIキーの取得から、Node.jsとPythonそれぞれの公式SDK
          の導入、最初の呼び出しまでを一通り行います。 SDK
          がブラウザからの呼び出しを既定で拒否する理由も、ここで先に押さえます。
        </p>

        <WhyNowBox
          tags={[
            "TYPESAFE_API_KEY",
            "@typesafe-ai/sdk",
            "typesafe-sdk",
            "Node.js 22",
            "Python 3.11",
          ]}
        >
          <p>
            JevのAPIはキー1
            つで呼べます。環境構築で詰まる箇所は、キーの置き場所と、どこから呼ぶかの
            2点です。 この2
            点を最初に正しく決めておくと、後のサンプルアプリでそのまま使い回せます。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          {/* APIキー */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <KeyRound className="text-primary" size={28} />
              1. APIキーと環境変数
            </h2>
            <p className="text-muted-foreground mb-6 leading-relaxed">
              公式の両SDKは、環境変数{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                TYPESAFE_API_KEY
              </code>{" "}
              から キーを読みます。Python SDKのREADMEは「Set TYPESAFE_API_KEY
              in your environment, then instantiate and use the
              client:」と書いています。 キーはTypeSafe AI
              のコンソール（
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                https://console.typesafe.ai/keys
              </code>
              ）で発行します。公式のQuick startがこの場所を案内しています。
            </p>
            <CodeBlock
              language="bash"
              title=".env（リポジトリにはコミットしない）"
              code={`TYPESAFE_API_KEY=<コンソールで発行したキーをそのまま貼る>`}
            />
            <p className="text-muted-foreground mt-3 mb-4 leading-relaxed">
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                .gitignore
              </code>{" "}
              に{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                .env
              </code>{" "}
              が入っていることを先に確認します。 ファイルを自動で読むのは
              Next.jsだけで、Next.jsは{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                .env.local
              </code>{" "}
              をサーバー側で読みます。 Node.jsとtsxは{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                .env
              </code>{" "}
              を自動では読まないので、スクリプト単体で動かすときは実行コマンドに{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                --env-file=.env
              </code>{" "}
              を付けます（STEP 13と同じくシェルでexportしても動きます）。
              Pythonでは{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                python-dotenv
              </code>{" "}
              の{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                load_dotenv()
              </code>{" "}
              で読み込みます。どちらも次の節のコードにそのまま入れてあります。
            </p>
            <InfoBox type="warning" title="NEXT_PUBLIC_ を付けない">
              Next.jsで環境変数名に{" "}
              <code className="text-sm bg-muted px-1 rounded">
                NEXT_PUBLIC_
              </code>{" "}
              を付けると、その値はブラウザに配布されるバンドルへ埋め込まれます。
              APIキーは必ずプレフィックス無しのまま、サーバー側（Route Handler
              / Server Actions）からだけ参照します。
            </InfoBox>
          </section>

          {/* Node.js */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <Terminal className="text-primary" size={28} />
              2. Node.js / TypeScript SDK
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              公式パッケージは{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                @typesafe-ai/sdk
              </code>{" "}
              です。 この教材は0.7.0で確認しています。0.7.0の
              READMEは「Install the SDK (Node.js 22 or
              newer)」と書き、package.jsonのenginesも{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                {'"node": ">=22"'}
              </code>{" "}
              です。そのためNode.js 22以上を使います。 リクエスト本文の
              zstd圧縮はNode.js 22.15以上で働き、それより前のバージョンでは圧縮せずに送ります。
              ESM・CommonJS・TypeScriptの型宣言が同梱されています。
            </p>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              まず作業用のフォルダを作り、その中でpackage.jsonを用意します。
              このSTEPのファイル（.env・hello-jev.mts・hello_jev.py）は、すべてこのフォルダに置きます。
            </p>
            <CodeBlock
              language="bash"
              title="作業フォルダを作る"
              code={`node --version   # v22以上であることを確かめる
mkdir hello-jev && cd hello-jev
npm init -y`}
            />
            <CodeBlock
              language="bash"
              title="インストール（バージョンを固定する）"
              code={`npm install @typesafe-ai/sdk@0.7.0
# pnpm add @typesafe-ai/sdk@0.7.0 / yarn add @typesafe-ai/sdk@0.7.0でも同じ`}
            />
            <InfoBox type="info" title="仕様は範囲、実測はlockfile">
              <code className="text-sm bg-muted px-1 rounded">@0.7.0</code>{" "}
              を付けても、npmはpackage.jsonに{" "}
              <code className="text-sm bg-muted px-1 rounded">^0.7.0</code>{" "}
              という範囲で書きます。0.x系の{" "}
              <code className="text-sm bg-muted px-1 rounded">^</code>{" "}
              は0.7.0以上0.8.0未満を許すので、後から{" "}
              <code className="text-sm bg-muted px-1 rounded">npm install</code>{" "}
              し直すと0.7.xの新しいバージョンが入ることがあります。実際に入ったバージョンは
              package-lock.jsonに記録され、{" "}
              <code className="text-sm bg-muted px-1 rounded">
                npm ls @typesafe-ai/sdk
              </code>{" "}
              で確かめられます。package.jsonにも範囲ではなく版そのものを書きたいときは{" "}
              <code className="text-sm bg-muted px-1 rounded">
                --save-exact
              </code>{" "}
              を付けます。
            </InfoBox>
            <p className="text-muted-foreground mt-6 mb-4 leading-relaxed">
              同じフォルダに、節1の{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                .env
              </code>{" "}
              を作ってキーを書きます。Gitで管理するなら{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                .gitignore
              </code>{" "}
              にも{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                .env
              </code>{" "}
              を書いておきます。
            </p>
            <p className="text-muted-foreground mt-6 mb-4 leading-relaxed">
              最初の呼び出しです。
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                TypeSafeClient
              </code>{" "}
              は引数なしで作ると環境変数からキーを読みます。 質問は{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                noul
              </code>{" "}
              /{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                choice
              </code>{" "}
              /{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                score
              </code>{" "}
              のヘルパーで作ります。
            </p>
            <CodeBlock
              language="ts"
              title="hello-jev.mts"
              code={`import { noul, TypeSafeClient } from "@typesafe-ai/sdk";

const client = new TypeSafeClient();

const { answers, model, usage } = await client.systemOne({
  state: "I was charged twice. Please help.",
  questions: {
    billing: noul("Is this about billing?"),
  },
});

console.log(model);                 // 答えたモデルの名前
console.log(answers.billing.noul);  // 0〜1の数値。1に近いほど「はい」
console.log(usage);                 // { input_tokens, output_tokens }`}
            />
            <CodeBlock
              language="bash"
              title="実行（Node.js 22以上。TypeScriptはtsxで直接実行）"
              code={`npx tsx --env-file=.env hello-jev.mts`}
            />
            <p className="text-muted-foreground mt-3 leading-relaxed">
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                --env-file=.env
              </code>{" "}
              はNode.jsのオプションで、tsxはこれをNode.jsにそのまま渡します。
              これで.envの値がprocess.envに入り、引数なしのTypeSafeClient
              がTYPESAFE_API_KEYを見つけられます。 付けずに実行すると、後述の「No
              API key was provided」で止まります。
            </p>
            <p className="text-muted-foreground mt-3 leading-relaxed">
              拡張子を{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                .mts
              </code>{" "}
              にしているのは、このコードがトップレベルのawaitを使うためです。
              package.jsonに{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                {'"type": "module"'}
              </code>{" "}
              が無いディレクトリ（npm initの既定）で同じ内容を{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                .ts
              </code>{" "}
              として実行すると、tsxは「Top-level await is currently not
              supported with the {'"cjs"'} output format」で止まります（2026-09-20
              にtsx 4.23.12とNode.js 24.20.0で確認）。{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                .mts
              </code>{" "}
              はESモジュールとして扱われるので、そのまま動きます。
            </p>
            <p className="text-muted-foreground mt-3 leading-relaxed">
              公式ドキュメントのModelsページは、応答のmodelには答えたモデルのバージョン付きID（2026-09-20
              時点では{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                jev-1.13.0
              </code>
              ）が入るとしています。同じページによると、バージョン付きIDはリクエストのmodel
              にも指定できます。版を固定したいときは、systemOneの引数に{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                {'model: "jev-1.13.0"'}
              </code>{" "}
              を足すか、後述の環境変数TYPESAFE_DEFAULT_MODELに同じ値を入れます。
            </p>
            <p className="text-muted-foreground mt-3 leading-relaxed">
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                answers.billing.noul
              </code>{" "}
              が数値で出れば環境構築は完了です。 型定義上、
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                answers
              </code>{" "}
              のキーと答えの型は、渡したquestionsから推論されます。 README
              はこれを「Answer types are inferred from your
              questions.」と説明しています。
            </p>
          </section>

          {/* Python */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              3. Python SDK
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              公式パッケージは{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                typesafe-sdk
              </code>
              です。 この教材は0.7.6で確認しています。0.7.6はPython
              3.11以上を求めます（0.7.5以前は3.10以上）。Python
              3.10では下のバージョン指定（==0.7.6）に合うものが見つからずインストールが止まるので、3.11以上で始めます。
              READMEは{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                uv add
              </code>{" "}
              で案内していますが、pipでも入ります。 名前の似た別パッケージ（
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                typesafe
              </code>{" "}
              など）は無関係なので、名前を正確に打ちます。
            </p>
            <CodeBlock
              language="bash"
              title="インストール"
              code={`# 節2で作ったhello-jevフォルダの中で続ける
# Pythonだけ使う場合は、先にmkdir hello-jev && cd hello-jev
python3 --version   # 3.11以上であることを確かめる

# pipで入れる場合（仮想環境を作ってから入れる）
python3 -m venv .venv
source .venv/bin/activate   # Windowsは .venv\\Scripts\\activate
pip install typesafe-sdk==0.7.6 python-dotenv

# uvで入れる場合（uv addはpyproject.tomlを使うので、先にuv init --bareで作る）
uv init --bare
uv add typesafe-sdk==0.7.6 python-dotenv`}
            />
            <CodeBlock
              language="python"
              title="hello_jev.py（公式READMEの例に.envの読み込みを足したもの）"
              code={`from dotenv import load_dotenv
from typesafe_sdk import Choice, TypeSafeClient

load_dotenv()  # 同じフォルダの.envを読み、TYPESAFE_API_KEYを環境変数に入れる

with TypeSafeClient() as client:
    response = client.system_one(
        state={"document": "I was charged twice. Please fix this ASAP."},
        questions={
            "category": Choice(
                instructions="What is this ticket about?",
                criteria={"billing": None, "technical": None, "other": None},
            ),
        },
    )

print(response.choices["category"].choice)`}
            />
            <CodeBlock
              language="bash"
              title="実行（Python 3.11以上）"
              code={`python hello_jev.py
# uvの場合はuv run python hello_jev.py`}
            />
            <p className="text-muted-foreground mt-3 leading-relaxed">
              Python側は{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                with
              </code>{" "}
              で接続を閉じます。 応答は{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                response.answers
              </code>{" "}
              に全質問分が入り、 型ごとに絞った{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                nouls
              </code>{" "}
              /{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                choices
              </code>{" "}
              /{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                scores
              </code>{" "}
              も用意されています。 非同期版は{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                AsyncTypeSafeClient
              </code>{" "}
              です。
            </p>
          </section>

          {/* ブラウザから呼ばない */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <ShieldAlert className="text-primary" size={28} />
              4. ブラウザからは呼ばない
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              JavaScript SDK
              は、ブラウザで実行されていることを検出すると初期化時にエラーを投げます。
              型定義のオプション{" "}
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
                dangerouslyAllowBrowser
              </code>{" "}
              の説明は 「Allow browser use, exposing the API key to page users.
              Default: false.」です。 名前のとおり、これをtrue
              にするとページを開いた全員にAPIキーを渡すことになります。
            </p>
            <div className="rounded-xl border border-border bg-card p-6">
              <p className="text-sm font-semibold text-foreground mb-4">
                推奨する構成
              </p>
              <div className="space-y-3">
                {[
                  {
                    step: "1",
                    label: "ブラウザ（React）",
                    desc: "判断したい内容を自分のサーバーのAPIにPOSTする",
                  },
                  {
                    step: "2",
                    label: "サーバー（Next.js Route Handlerなど）",
                    desc: "TYPESAFE_API_KEYを持ち、SDKでJevを呼ぶ",
                  },
                  {
                    step: "3",
                    label: "ブラウザ（React）",
                    desc: "サーバーが整形した結果（ラベル・確率）だけを受け取って描画する",
                  },
                ].map((item) => (
                  <div key={item.step} className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                      <span className="text-primary text-xs font-bold">
                        {item.step}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {item.label}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <p className="text-muted-foreground mt-4 leading-relaxed">
              STEP 18〜22のサンプルアプリはこの構成で、実際にJev
              を呼んで動かします。学習ステップ（STEP
              15〜16）のチャレンジはブラウザ内の練習なのでAPIを呼びませんが、
              サンプルアプリではSTEP 13で用意したAPIキーが必要です。
            </p>
          </section>

          {/* 環境変数と既定値 */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6 flex items-center gap-3">
              <Wrench className="text-primary" size={28} />
              5. 環境変数と既定値
            </h2>
            <p className="text-muted-foreground mb-4 leading-relaxed">
              両SDK
              は同じ環境変数名を使います。コードで渡した値が環境変数より優先されます。既定値は
              SDKに同梱された定義（JavaScript SDK 0.7.0、Python SDK
              0.7.6）と、公式ドキュメントの環境変数の表（2026-09-20時点）から起こしています。
              TYPESAFE_LOG_LEVELはSDKによって値の書き方と既定が違います。
            </p>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted">
                    <th className="text-left py-3 px-4 font-bold text-foreground">
                      環境変数
                    </th>
                    <th className="text-left py-3 px-4 font-bold text-foreground">
                      役割
                    </th>
                    <th className="text-left py-3 px-4 font-bold text-foreground">
                      既定値
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr className="bg-card">
                    <td className="py-3 px-4 font-mono text-xs text-foreground">
                      TYPESAFE_API_KEY
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      APIキー（必須）
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      無し。未設定だと初期化時にエラー
                    </td>
                  </tr>
                  <tr className="bg-card">
                    <td className="py-3 px-4 font-mono text-xs text-foreground">
                      TYPESAFE_BASE_URL
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      APIのルートURL
                    </td>
                    <td className="py-3 px-4 text-muted-foreground font-mono text-xs">
                      https://api.typesafe.ai
                    </td>
                  </tr>
                  <tr className="bg-card">
                    <td className="py-3 px-4 font-mono text-xs text-foreground">
                      TYPESAFE_DEFAULT_MODEL
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      modelを省略したときのモデル名
                    </td>
                    <td className="py-3 px-4 text-muted-foreground font-mono text-xs">
                      jev-latest
                    </td>
                  </tr>
                  <tr className="bg-card">
                    <td className="py-3 px-4 font-mono text-xs text-foreground">
                      TYPESAFE_LOG_LEVEL
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      SDKのログ量。JavaScript SDKはdebug / info / warn / error
                      / off、Python SDKはdebug / info / warning（warnも同じ扱い）/
                      error / off
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      JavaScript SDKはwarn。Python SDK
                      は未設定（公式の表でunset。ログの設定はPython標準の
                      loggingに従う）
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
              タイムアウトの既定はJavaScript SDKが1試行あたり10000
              ミリ秒、Python SDKが10.0秒です。リトライの既定はSTEP 16
              で扱います。
              <code className="text-sm bg-muted px-1 rounded">
                TYPESAFE_LOG_LEVEL=debug
              </code>{" "}
              はリクエストのヘッダーと本文をログに出します。
              型定義の注記どおり、キーなどの認証ヘッダーは伏せられますが本文は伏せられないので、本番では使いません。
            </p>
          </section>

          {/* よくあるエラー */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">
              よくあるエラーと対処
            </h2>
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="font-mono text-xs text-foreground mb-2">
                  TypeSafeError: No API key was provided. Pass `apiKey` to the
                  TypeSafeClient constructor or set the TYPESAFE_API_KEY
                  environment variable.
                </p>
                <p className="text-sm text-muted-foreground mb-2">
                  環境変数が読めていません。実行のしかたごとに次を確認します。
                </p>
                <ul className="text-sm text-muted-foreground list-disc pl-5 space-y-1">
                  <li>
                    tsx / Node.js:
                    .envは自動では読まれません。実行コマンドに--env-file=.env
                    を付けているか、.envが実行したフォルダ（hello-jev）にあるかを見ます。
                    シェルでexportした場合は、同じターミナルで実行しているかを見ます。
                  </li>
                  <li>
                    Python: load_dotenv()がTypeSafeClient()より前にあるか、
                    python-dotenvを有効にした仮想環境に入れているかを見ます。
                    Pythonのメッセージは「No API key was provided. Pass api_key or
                    set the TYPESAFE_API_KEY environment variable.」です。
                  </li>
                  <li>
                    Next.js: .env.localの置き場所（プロジェクトルート）と、dev
                    サーバーの再起動を確認します。
                  </li>
                  <li>
                    どの場合も、.envの変数名がTYPESAFE_API_KEY
                    と一字一句同じか、値の前後に空白が無いかを見ます。
                  </li>
                </ul>
              </div>
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="font-mono text-xs text-foreground mb-2">
                  TypeSafeError: TypeSafeClient is running in a browser, which
                  would expose your API key to anyone using the page. …
                </p>
                <p className="text-sm text-muted-foreground">
                  クライアントコンポーネントからSDKをimport
                  しています。呼び出しをRoute HandlerかServer Action
                  に移します。
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="font-mono text-xs text-foreground mb-2">
                  AuthenticationError（HTTP 401）
                </p>
                <p className="text-sm text-muted-foreground">
                  キーの値が違うか失効しています。コンソールで再発行し、前後の空白や引用符が混ざっていないかを見ます。
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="font-mono text-xs text-foreground mb-2">
                  TypeSafeError: At least one question is required.
                </p>
                <p className="text-sm text-muted-foreground">
                  questionsが空です。SDKは送信前に検査して弾きます。scoreの
                  criteriaが2段階未満のときも同様にローカルで弾かれます。
                </p>
              </div>
            </div>
          </section>

          {/* Challenge */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-6">
              コーディングチャレンジ
            </h2>
            <CodingChallenge
              title="最初の呼び出しを完成させる"
              description="___ を埋めて、環境変数からキーを読むクライアントでnoulの質問を1つ投げ、確率を表示するコードにしてください。"
              preview={false}
              previewType="terminal"
              initialCode={`import { noul, ___ } from "@typesafe-ai/sdk";

const client = new ___();

const { answers } = await client.___({
  state: "The build failed after upgrading Node.js.",
  questions: {
    technical: noul("Is this a technical issue?"),
  },
});

console.log(answers.technical.___);`}
              answer={`import { noul, TypeSafeClient } from "@typesafe-ai/sdk";

const client = new TypeSafeClient();

const { answers } = await client.systemOne({
  state: "The build failed after upgrading Node.js.",
  questions: {
    technical: noul("Is this a technical issue?"),
  },
});

console.log(answers.technical.noul);`}
              hints={[
                "importするのは、質問を作るnoulと、APIを呼ぶクライアントのクラスの2つです",
                "クライアントは、importしたクラスをnewで作ります。引数を渡さなければ、環境変数のキーを読みます",
                "質問を投げるメソッドは、hello-jev.mtsの例でclientに続けて書いている名前です",
                "answersには、質問に付けた名前（technical）で答えが入ります。その下の値は、質問の形と同じ名前のプロパティにあります",
              ]}
              keywords={[
                ["noul, TypeSafeClient }", "TypeSafeClient, noul }", "noul, TypeSafeClient, }", "TypeSafeClient, noul, }"],
                "new TypeSafeClient(",
                "client.systemOne(",
                ["answers.technical.noul)", "answers.technical.noul}", "answers.technical.noul.toFixed("],
              ]}
            />
          </section>

          {/* Quiz */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-6">
              理解度チェック
            </h2>
            <Quiz
              question="Next.jsアプリでJevを呼ぶ場所として適切なのは？"
              options={[
                { label: "クライアントコンポーネントのuseEffectの中" },
                {
                  label: "Route HandlerやServer Actionなどサーバー側",
                  correct: true,
                },
                {
                  label:
                    "NEXT_PUBLIC_TYPESAFE_API_KEYを定義してブラウザから直接",
                },
                { label: "どこでも同じ" },
              ]}
              explanation="SDKはブラウザ実行を既定で拒否します。APIキーはサーバー側だけが持ち、ブラウザには整形済みの結果だけを返す構成にします。"
            />
          </section>

          <section>
            <ReferenceLinks
              links={[
                {
                  title: "TypeSafe AI Docs — JavaScript SDK",
                  url: "https://docs.typesafe.ai/sdk/javascript",
                  description:
                    "npmパッケージのhomepageに指定されているSDKドキュメント。",
                },
                {
                  title: "TypeSafe AI Docs — Quick start",
                  url: "https://docs.typesafe.ai/introduction/quickstart",
                  description: "APIキーを発行する場所の案内。",
                },
                {
                  title: "TypeSafe AI Docs — Models",
                  url: "https://docs.typesafe.ai/models",
                  description:
                    "応答のmodelに入るバージョン付きIDとエイリアスの説明。",
                },
                {
                  title: "TypeSafe AI Docs — Python SDK",
                  url: "https://docs.typesafe.ai/sdk/python/",
                  description:
                    "PyPIパッケージのDocumentationに指定されているSDKドキュメント。",
                },
              ]}
            />
          </section>
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
