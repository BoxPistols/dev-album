import CodeBlock from '@/components/CodeBlock';
import InfoBox from '@/components/InfoBox';
import WhyNowBox from '@/components/WhyNowBox';
import PageNavigation from '@/components/PageNavigation';
import StepBadge from '@/components/StepBadge';
import StepLink from '@/components/StepLink';
import Quiz from '@/components/Quiz';
import ReferenceLinks from '@/components/ReferenceLinks';
import Faq from '@/components/Faq';
import NextPlayground from '@/features/nextjs/NextPlayground';
import { NEXT16_CACHE_COMPONENTS, NEXT16_PROXY } from '@/features/nextjs/samples/next16';
import VersionBoard from '@/features/nextjs/versions/VersionBoard';

export default function Next16Features() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <div className="mb-4">
          <StepBadge />
        </div>
        <h1 className="text-4xl md:text-5xl font-extrabold text-foreground mb-6">Next.js 16の新機能</h1>
        <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
          Next.js 16では、Turbopackが既定のバンドラーになり、middlewareがproxyへ改称され、Cache Componentsが導入されました。
          15から上げるときに手を入れる所を、変更点ごとに見ていきます。
        </p>

        <WhyNowBox tags={['Next.js 16', 'Turbopack', 'proxy', 'cacheComponents', 'React Compiler', 'アップグレード']}>
          <p>
            2026-11-07時点のnpmのlatestは16.4.5で、新規プロジェクトは16系で始まります。
            15で入った変更は<StepLink to="/react/nextjs-advanced/next15-features" />で扱います。
          </p>
        </WhyNowBox>

        <section className="mt-8">
          <h2 className="text-2xl font-bold text-foreground mb-4">バージョンを切り替えて、動かなくなる所を探す</h2>
          <p className="text-foreground/80 mb-4 leading-relaxed">
            14で動いていた6か所のコードを、そのまま15と16へ持っていったときの違いを並べました。
            書き直した形が、古いバージョンでも動くかどうかも確かめられます。
          </p>
          <VersionBoard />
        </section>

        <div className="space-y-12 mt-8">

          {/* 変更点 */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">実務への影響が大きい5点</h2>
            <p className="text-foreground/80 mb-4 leading-relaxed">
              Next.js 16は2025年10月21日に公開されました。2026年10月6日公開の16.4では、<code className="text-sm bg-muted px-1.5 py-0.5 rounded">create-next-app</code>が生成する設定も変わっています。
              ここでは実務への影響が大きい5点を扱います。Cache ComponentsとReact Compilerの使い方は<StepLink to="/react/nextjs-advanced/next15-ppr" />で詳しく扱います。
            </p>

            <h3 className="text-lg font-semibold text-foreground mb-3">Turbopackの既定化とビルド対応</h3>
            <p className="text-foreground/80 mb-4 leading-relaxed">
              Next.js 16で、Turbopackは<code className="text-sm bg-muted px-1.5 py-0.5 rounded">next dev</code>と<code className="text-sm bg-muted px-1.5 py-0.5 rounded">next build</code>の両方で既定のバンドラーになりました。
              15まで必要だった<code className="text-sm bg-muted px-1.5 py-0.5 rounded">--turbopack</code>フラグは要りません。webpackを使い続けるときは<code className="text-sm bg-muted px-1.5 py-0.5 rounded">--webpack</code>を付けます。
              公式ブログは本番ビルドが2〜5倍、Fast Refreshが最大10倍速いとしていますが、これは公式の提示値で、手元の速度はプロジェクトの規模や構成で変わります。
            </p>

            <CodeBlock
              code={`// package.json（Next.js 16）
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start"
  }
}

// webpackを使い続ける場合
{
  "scripts": {
    "dev": "next dev --webpack",
    "build": "next build --webpack",
    "start": "next start"
  }
}`}
              language="json"
              title="バンドラーの指定"
            />

            <InfoBox type="warning" title="webpackの設定があるとnext buildは失敗する">
              <p>
                <code className="text-sm bg-muted px-1.5 py-0.5 rounded">next.config</code>にカスタムの<code className="text-sm bg-muted px-1.5 py-0.5 rounded">webpack</code>設定があるプロジェクトで<code className="text-sm bg-muted px-1.5 py-0.5 rounded">next build</code>を実行すると、誤設定を防ぐためにビルドが失敗します。
                対処は3つです。設定を無視してTurbopackで進める<code className="text-sm bg-muted px-1.5 py-0.5 rounded">next build --turbopack</code>、
                設定をTurbopack向けのオプションへ移す方法、<code className="text-sm bg-muted px-1.5 py-0.5 rounded">--webpack</code>でwebpackを使い続ける方法です。
                自分で設定していなくても、プラグインが<code className="text-sm bg-muted px-1.5 py-0.5 rounded">webpack</code>オプションを足していることがあります。
              </p>
            </InfoBox>

            <h3 className="text-lg font-semibold text-foreground mb-3 mt-8">middlewareからproxyへ</h3>
            <p className="text-foreground/80 mb-4 leading-relaxed">
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">middleware</code>のファイル規約は非推奨になり、<code className="text-sm bg-muted px-1.5 py-0.5 rounded">proxy</code>へ改称されました。ファイル名と関数名の両方を変えます。
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">proxy</code>のランタイムは<code className="text-sm bg-muted px-1.5 py-0.5 rounded">nodejs</code>で、変更できません。<code className="text-sm bg-muted px-1.5 py-0.5 rounded">edge</code>ランタイムを使い続けるときは<code className="text-sm bg-muted px-1.5 py-0.5 rounded">middleware</code>のまま残します。
            </p>

            <div className="mb-6">
              <NextPlayground sample={NEXT16_PROXY} />
            </div>

            <CodeBlock
              code={`# ファイル名と関数名をまとめて書き換える
npx @next/codemod@canary middleware-to-proxy .

# 手で変える場合
mv middleware.ts proxy.ts

// proxy.ts
export function proxy(request: NextRequest) {
  return NextResponse.redirect(new URL('/home', request.url));
}`}
              language="bash"
              title="middlewareからproxyへの移行"
            />

            <h3 className="text-lg font-semibold text-foreground mb-3 mt-8">cacheComponents</h3>
            <p className="text-foreground/80 mb-4 leading-relaxed">
              Cache Componentsは<code className="text-sm bg-muted px-1.5 py-0.5 rounded">'use cache'</code>ディレクティブを中心に、ページ・コンポーネント・関数の単位でキャッシュを指定する仕組みです。
              データ取得は既定でリクエスト時に実行され、キャッシュするものを明示します。
              Next.js 16で<code className="text-sm bg-muted px-1.5 py-0.5 rounded">experimental.ppr</code>、<code className="text-sm bg-muted px-1.5 py-0.5 rounded">experimental.dynamicIO</code>、<code className="text-sm bg-muted px-1.5 py-0.5 rounded">experimental.useCache</code>は削除され、
              トップレベルの<code className="text-sm bg-muted px-1.5 py-0.5 rounded">cacheComponents</code>に統合されました。公式ブログは、Next.js 17でこのモデルを既定にするとしています。
            </p>

            <div className="mb-6">
              <NextPlayground sample={NEXT16_CACHE_COMPONENTS} />
            </div>

            <CodeBlock
              code={`// next.config.ts
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: true,
  // 16.3以降。公式は一緒に明示するよう案内している。未設定だと警告が出る
  partialPrefetching: true,
};

export default nextConfig;`}
              language="typescript"
              title="Cache Componentsの有効化"
            />

            <InfoBox type="warning" title="新規プロジェクトでは最初から有効になっている">
              <p>
                仕様では、Next.js 16の公開時点でCache Componentsはフラグを書いて有効にする機能でした。
                実測では、2026-11-07に<code className="text-sm bg-muted px-1.5 py-0.5 rounded">create-next-app</code> 16.4.5で作ったプロジェクトの<code className="text-sm bg-muted px-1.5 py-0.5 rounded">next.config.ts</code>に<code className="text-sm bg-muted px-1.5 py-0.5 rounded">cacheComponents: true</code>が入っていました。
                理由は、16.4から新規アプリで既定で有効になったためです。
                このとき<code className="text-sm bg-muted px-1.5 py-0.5 rounded">export const revalidate</code>や<code className="text-sm bg-muted px-1.5 py-0.5 rounded">export const dynamic</code>はビルドエラーになり、
                <code className="text-sm bg-muted px-1.5 py-0.5 rounded">Suspense</code>の外でキャッシュしない<code className="text-sm bg-muted px-1.5 py-0.5 rounded">fetch</code>を呼ぶページも、プリレンダーのエラーでビルドが止まります。
                <StepLink to="/react/nextjs-advanced/next15-features" />にあるルートセグメント設定の例は、Cache Componentsを無効にしたプロジェクト向けです。
              </p>
            </InfoBox>

            <h3 className="text-lg font-semibold text-foreground mb-3 mt-8">React Compiler</h3>
            <p className="text-foreground/80 mb-4 leading-relaxed">
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">reactCompiler</code>は<code className="text-sm bg-muted px-1.5 py-0.5 rounded">experimental</code>から昇格し、stableになりました。既定では無効です。
              有効にするには<code className="text-sm bg-muted px-1.5 py-0.5 rounded">babel-plugin-react-compiler</code>を入れて、<code className="text-sm bg-muted px-1.5 py-0.5 rounded">reactCompiler: true</code>を書きます。
              Babelを使うため、開発時とビルド時のコンパイル時間は増えます。
            </p>

            <CodeBlock
              code={`# プラグインを入れる
npm install -D babel-plugin-react-compiler

// next.config.ts
const nextConfig: NextConfig = {
  reactCompiler: true,
};`}
              language="bash"
              title="React Compilerの有効化"
            />

            <h3 className="text-lg font-semibold text-foreground mb-3 mt-8">Node.jsの要件</h3>
            <p className="text-foreground/80 mb-4 leading-relaxed">
              Next.js 16はNode.js 18をサポートしません。動作環境の下限は次のとおりです。
            </p>

            <div className="overflow-x-auto mb-4">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 text-foreground font-semibold">項目</th>
                    <th className="text-left py-3 px-4 text-foreground font-semibold">Next.js 16の要件</th>
                  </tr>
                </thead>
                <tbody className="text-foreground/80">
                  <tr className="border-b border-border/50">
                    <td className="py-3 px-4 font-medium">Node.js</td>
                    <td className="py-3 px-4">20.9.0以上</td>
                  </tr>
                  <tr className="border-b border-border/50">
                    <td className="py-3 px-4 font-medium">TypeScript</td>
                    <td className="py-3 px-4">5.1.0以上</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-medium">ブラウザ</td>
                    <td className="py-3 px-4">Chrome 111+、Edge 111+、Firefox 111+、Safari 16.4+</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p className="text-foreground/80 leading-relaxed">
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">params</code>や<code className="text-sm bg-muted px-1.5 py-0.5 rounded">cookies()</code>の同期アクセスも16で完全に削除され、15の移行期間に残っていた書き方は動かなくなります。
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">revalidateTag()</code>は第2引数に<code className="text-sm bg-muted px-1.5 py-0.5 rounded">cacheLife</code>プロファイルが必要になりました。
              公式が勧める<code className="text-sm bg-muted px-1.5 py-0.5 rounded">"max"</code>は、次に開いた人にまず古い内容を返し、裏で新しくします。
              書いた本人の画面にすぐ出したいときは、Server Actionで<code className="text-sm bg-muted px-1.5 py-0.5 rounded">updateTag()</code>を使います。
            </p>
          </section>

          {/* まとめ */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">Next.js 16の変更点まとめ</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 text-foreground font-semibold">機能</th>
                    <th className="text-left py-3 px-4 text-foreground font-semibold">変更内容</th>
                    <th className="text-left py-3 px-4 text-foreground font-semibold">影響</th>
                  </tr>
                </thead>
                <tbody className="text-foreground/80">
                  <tr className="border-b border-border/50">
                    <td className="py-3 px-4 font-medium">Turbopack</td>
                    <td className="py-3 px-4">devとbuildの既定に</td>
                    <td className="py-3 px-4 text-red-700 dark:text-red-300">破壊的変更</td>
                  </tr>
                  <tr className="border-b border-border/50">
                    <td className="py-3 px-4 font-medium">proxy</td>
                    <td className="py-3 px-4">middlewareから改称</td>
                    <td className="py-3 px-4 text-red-700 dark:text-red-300">非推奨化</td>
                  </tr>
                  <tr className="border-b border-border/50">
                    <td className="py-3 px-4 font-medium">cacheComponents</td>
                    <td className="py-3 px-4">ppr / dynamicIO / useCacheを統合。16.4から新規アプリで有効</td>
                    <td className="py-3 px-4">新機能</td>
                  </tr>
                  <tr className="border-b border-border/50">
                    <td className="py-3 px-4 font-medium">React Compiler</td>
                    <td className="py-3 px-4">stableに昇格。既定は無効</td>
                    <td className="py-3 px-4">新機能</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-medium">Node.js</td>
                    <td className="py-3 px-4">20.9.0以上が必須</td>
                    <td className="py-3 px-4 text-red-700 dark:text-red-300">破壊的変更</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Quiz */}
          <section>
            <Quiz
              question="Next.js 16でnext buildを実行したとき、既定で使われるバンドラーはどれですか？"
              options={[
                { label: 'webpack' },
                { label: 'Turbopack', correct: true },
                { label: 'Rspack' },
                { label: 'Vite' },
              ]}
              explanation="Next.js 16でTurbopackはnext devとnext buildの両方で既定になりました。webpackを使い続けるときは--webpackを付けます。Next.js 15.0で安定版になったのは開発サーバーだけで、本番ビルドは16.0で安定版になりました。"
            />
          </section>

          {/* ReferenceLinks */}
          <section>
            <ReferenceLinks
              links={[
                {
                  title: 'Next.js 16リリースブログ',
                  url: 'https://nextjs.org/blog/next-16',
                  description: 'Next.js 16の全変更点の公式発表',
                },
                {
                  title: 'Next.js 16.4リリースブログ',
                  url: 'https://nextjs.org/blog/next-16-4',
                  description: '新規アプリでCache Componentsが既定で有効になったバージョンの公式発表',
                },
                {
                  title: 'Next.js 16アップグレードガイド',
                  url: 'https://nextjs.org/docs/app/guides/upgrading/version-16',
                  description: 'Next.js 15からのアップグレード手順と破壊的変更の一覧',
                },
                {
                  title: 'Turbopack - Next.js Docs',
                  url: 'https://nextjs.org/docs/app/api-reference/turbopack',
                  description: 'Turbopackのアーキテクチャと設定方法',
                },
              ]}
            />
          </section>

          {/* FAQ */}
          <section>
            <Faq
              items={[
                {
                  question: 'Next.js 15から16へのアップグレードはどう進めますか？',
                  answer: 'npx @next/codemod@canary upgrade latestを実行すると、turbopack設定の移動、next lintからESLint CLIへの移行、middlewareからproxyへの移行などを自動で処理します。このcodemodはすべての移行を実行するわけではありません。同期のparamsやcookies()が残っているときは、npx @next/codemod@canary next-async-request-api .も実行します。',
                },
                {
                  question: 'Turbopackはwebpackのプラグインと互換性がありますか？',
                  answer: 'いいえ、Turbopackはwebpackプラグインに対応していません。webpackローダーには対応しています。CSS Modules・PostCSS・静的アセットのインポートといった主要機能は設定なしで動作します。一方でApp Routerのroot layout自動生成や、CSS Modulesの一部レガシー機能（単独の:local / :global、@valueルールなど）、sassOptions.functions、Yarn PnPは未対応と公式に明記されています。カスタムwebpack設定に依存している場合は、Next.js 16ではnext devとnext buildに--webpackを付けてwebpackを使い続けられます。',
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
