import CodeBlock from '@/components/CodeBlock';
import InfoBox from '@/components/InfoBox';
import WhyNowBox from '@/components/WhyNowBox';
import PageNavigation from '@/components/PageNavigation';
import StepBadge from '@/components/StepBadge';
import ReferenceLinks from '@/components/ReferenceLinks';
import CodingChallenge from '@/components/CodingChallenge';
import Quiz from '@/components/Quiz';
import StepLink from '@/components/StepLink';
import NextPlayground from '@/features/nextjs/NextPlayground';
import { FINAL_REPAIR } from '@/features/nextjs/samples/repair';

/** 学んだ題材を混ぜた問題と、復習に戻るページ */
const CHECKS = [
  {
    question: 'countが0のとき、() => { setCount(count + 1); setCount(count + 1); }を動かすボタンを1回押しました。countはいくつになりますか？',
    options: [{ label: '1', correct: true }, { label: '2' }, { label: '0' }, { label: 'エラーになる' }],
    explanation:
      '1回の描画の間、countは0のままです。どちらの行も「1にする」という予約になります。2つ増やしたいときは、setCount((current) => current + 1)のように、いまの値を受け取る書き方を使います。',
    review: '/react/state-events/use-state',
  },
  {
    question: '検索の言葉queryを変えても、結果が変わりません。useEffect(() => { search(query).then(setResults); }, [])と書いてあります。どこを直しますか？',
    options: [
      { label: '最後の[]を[query]にする', correct: true },
      { label: '最後の[]を消す' },
      { label: 'setResultsをuseStateの外に出す' },
      { label: 'queryを大文字にする' },
    ],
    explanation:
      '[]は「はじめの1回だけ」の意味です。中で使っているqueryを入れると、queryが変わるたびに動きます。[]を消すと、結果を入れた描画のあとにも動き、検索をくり返します。',
    review: '/react/hooks-deep/use-effect',
  },
  {
    question: 'app/items/page.tsxは、データの準備に3秒かかります。リンクを押したら、すぐに「読み込み中」を出したいです。何を足しますか？',
    options: [
      { label: 'app/items/loading.tsx', correct: true },
      { label: 'app/items/error.tsx' },
      { label: 'components/loading.tsx' },
      { label: 'app/items/template.tsx' },
    ],
    explanation:
      'loading.tsxは、同じフォルダのpage.tsxを待つ間に出ます。componentsに置いた部品は、自分で呼び出すまで出ません。',
    review: '/react/nextjs-server/loading-error',
  },
  {
    question: '前もって作ったページ/itemsに、Server Actionで商品を1つ足しました。データベースには入ったのに、/itemsの一覧には出ません。Server Actionに何を足しますか？',
    options: [
      { label: "保存したあとに、revalidatePath('/items')を呼ぶ", correct: true },
      { label: '保存したあとに、3秒待つ' },
      { label: "ファイルの1行目を'use client'に変える" },
      { label: 'location.reload()を呼ぶ' },
    ],
    explanation:
      '前もって作ったページは、作り直すまで古いままです。revalidatePathで、そのページを作り直すように伝えます。Server Actionはサーバーで動くので、ブラウザのlocationは使えません。',
    review: '/react/nextjs-practice/server-actions',
  },
  {
    question: '秘密の鍵が要る天気のAPIから値を読み、画面に出します。鍵は環境変数に入れました。鍵をブラウザに渡さない書き方はどれですか？',
    options: [
      { label: 'サーバーの部品でWEATHER_KEYを読み、APIを呼ぶ', correct: true },
      { label: 'ブラウザの部品でNEXT_PUBLIC_WEATHER_KEYを読み、APIを呼ぶ' },
      { label: 'サーバーの部品で鍵を読み、ブラウザの部品へpropsで渡す' },
      { label: '鍵をHTMLのdata属性に入れておく' },
    ],
    explanation:
      'NEXT_PUBLIC_の付いた値も、ブラウザの部品へ渡したpropsも、ブラウザに届きます。サーバーの中でAPIを呼び、受け取った天気だけを画面に渡します。',
    review: '/react/deploy/vercel',
  },
];

export default function Summary() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <div className="mb-4">
          <StepBadge />
        </div>
        <h1 className="text-4xl md:text-5xl font-extrabold text-foreground mb-6">総まとめと次のステップ</h1>
        <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
          ここまでの学習内容を振り返り、これから先の学習ロードマップを確認します。
          ReactとNext.jsの基礎を確認した段階で、次に進む方向を整理します。
        </p>

        <WhyNowBox tags={['振り返り', 'ロードマップ', 'ポートフォリオ', 'コミュニティ', '次のステップ']}>
          <p>
            STEP 1からSTEP 56までの学習、お疲れさまでした。
            React の基礎から Next.js のデプロイまで、デザイナーとして必要なフロントエンド開発の知識を体系的に学んできました。
            ここで一度立ち止まって全体を俯瞰し、学んだことを整理しましょう。
            そして、これからの成長に向けた次のステップを計画します。
          </p>
        </WhyNowBox>

        <section className="mt-8">
          <h2 className="text-2xl font-bold text-foreground mb-4">腕試し: 小さなお店を直す</h2>
          <p className="text-foreground/80 mb-4 leading-relaxed">
            部品の動く場所、動的なページ、ファイルの名前の決まりを、1つのアプリの中で使います。まず1つ目を直すと、画面が出ます。残りの2つは、どちらからでも構いません。
          </p>
          <NextPlayground sample={FINAL_REPAIR} />
          <p className="mt-4 text-sm text-foreground/80 leading-relaxed">
            手がかりが要るときは、<StepLink to="/react/nextjs-server/client" />、<StepLink to="/react/nextjs-basics/routing" />に戻って確かめられます。
          </p>
        </section>

        <div className="space-y-12 mt-12">
          {/* セクション 1: 学習の振り返り */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">学習の振り返り</h2>
            <p className="text-foreground/80 mb-6 leading-relaxed">
              あなたがこのマニュアルで学んだことを、フェーズごとに整理します。
            </p>

            <div className="space-y-4">
              <div className="rounded-lg border border-border p-5">
                <div className="flex items-center gap-3 mb-3">
                  <span className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm">1-10</span>
                  <h3 className="font-bold text-foreground">React の基礎</h3>
                </div>
                <p className="text-sm text-foreground/80 leading-relaxed mb-2">
                  HTML/CSS/JavaScript の基礎から始めて、React の核心を理解しました。
                </p>
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">JSX</span>
                  <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">コンポーネント</span>
                  <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">Props</span>
                  <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">条件分岐</span>
                  <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">リスト表示</span>
                </div>
              </div>

              <div className="rounded-lg border border-border p-5">
                <div className="flex items-center gap-3 mb-3">
                  <span className="flex-shrink-0 w-10 h-10 rounded-lg bg-green-100 text-green-800 flex items-center justify-center font-bold text-sm">11-19</span>
                  <h3 className="font-bold text-foreground">State とイベント / Hooks</h3>
                </div>
                <p className="text-sm text-foreground/80 leading-relaxed mb-2">
                  インタラクティブな UI を作るための状態管理とイベント処理を習得しました。
                </p>
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full">useState</span>
                  <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full">useEffect</span>
                  <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full">useRef</span>
                  <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full">カスタムフック</span>
                  <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full">フォーム</span>
                </div>
              </div>

              <div className="rounded-lg border border-border p-5">
                <div className="flex items-center gap-3 mb-3">
                  <span className="flex-shrink-0 w-10 h-10 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-sm">20-37</span>
                  <h3 className="font-bold text-foreground">CSS / Tailwind / MUI / 実践アプリ</h3>
                </div>
                <p className="text-sm text-foreground/80 leading-relaxed mb-2">
                  デザイナーの強みを活かせるスタイリングと、実践的なアプリ構築を経験しました。
                </p>
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">Tailwind CSS</span>
                  <span className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">MUI</span>
                  <span className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">レスポンシブ</span>
                  <span className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">テーマ</span>
                  <span className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">API連携</span>
                </div>
              </div>

              <div className="rounded-lg border border-border p-5">
                <div className="flex items-center gap-3 mb-3">
                  <span className="flex-shrink-0 w-10 h-10 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-bold text-sm">38-56</span>
                  <h3 className="font-bold text-foreground">Next.js とデプロイ</h3>
                </div>
                <p className="text-sm text-foreground/80 leading-relaxed mb-2">
                  プロダクション品質のアプリを構築・公開するための流れを確認しました。
                </p>
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs bg-orange-50 text-orange-700 px-2 py-0.5 rounded-full">App Router</span>
                  <span className="text-xs bg-orange-50 text-orange-700 px-2 py-0.5 rounded-full">Server Components</span>
                  <span className="text-xs bg-orange-50 text-orange-700 px-2 py-0.5 rounded-full">Server Actions</span>
                  <span className="text-xs bg-orange-50 text-orange-700 px-2 py-0.5 rounded-full">データフェッチ</span>
                  <span className="text-xs bg-orange-50 text-orange-700 px-2 py-0.5 rounded-full">Vercel</span>
                </div>
              </div>
            </div>
          </section>

          {/* セクション 2: 身についたスキル */}
          <section className="@container">
            <h2 className="text-2xl font-bold text-foreground mb-4">身についたスキルセット</h2>

            <div className="grid grid-cols-1 gap-4 md:@xl:grid-cols-2">
              <div className="rounded-lg border border-primary/30 bg-primary/5 p-5">
                <h3 className="font-bold text-foreground mb-3">できるようになったこと</h3>
                <ul className="space-y-2 text-sm text-foreground/80">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span>React コンポーネントの設計と実装</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span>Tailwind CSS / MUI でのスタイリング</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span>フォームの作成とバリデーション</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span>API との通信とデータ表示</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span>Next.js でのページ作成とルーティング</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span>Server / Client Component の使い分け</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span>Vercel へのデプロイと公開</span>
                  </li>
                </ul>
              </div>

              <div className="rounded-lg border border-border p-5">
                <h3 className="font-bold text-foreground mb-3">理解している概念</h3>
                <ul className="space-y-2 text-sm text-foreground/80">
                  <li className="flex items-start gap-2">
                    <span className="text-muted-foreground mt-1">&#9679;</span>
                    <span>コンポーネント指向の UI 設計</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-muted-foreground mt-1">&#9679;</span>
                    <span>宣言的 UI とリアクティブな状態管理</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-muted-foreground mt-1">&#9679;</span>
                    <span>SSR / SSG / CSR の違い</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-muted-foreground mt-1">&#9679;</span>
                    <span>ファイルベースルーティング</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-muted-foreground mt-1">&#9679;</span>
                    <span>キャッシュと再検証の仕組み</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-muted-foreground mt-1">&#9679;</span>
                    <span>画像最適化と SEO の基本</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-muted-foreground mt-1">&#9679;</span>
                    <span>環境変数とセキュリティの基本</span>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* 混ぜた問題 */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">題材を混ぜた問題</h2>
            <p className="text-foreground/80 mb-4 leading-relaxed">
              ReactとNext.jsの題材を混ぜてあります。迷った問題は、下のリンクから元のページに戻れます。
            </p>
            <CodingChallenge
              preview
              title="買い物メモを完成させる"
              description="3つの___を埋めます。商品を足す、買ったら消す、ぜんぶ買ったら知らせる、の3つが動くようにします。"
              initialCode={`function App() {
  const [items, setItems] = React.useState([
    { id: 1, name: 'りんご' },
    { id: 2, name: '牛乳' },
  ]);
  const [name, setName] = React.useState('');

  function add(event) {
    event.preventDefault();
    if (name === '') return;
    // いまの一覧の後ろに、新しい商品を足す
    setItems([...___, { id: Date.now(), name }]);
    setName('');
  }

  return (
    <div>
      <form onSubmit={add}>
        <label>
          買う物 <input value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <button>足す</button>
      </form>
      {items.length === 0 ? (
        <p>ぜんぶ買いました</p>
      ) : (
        <ul>
          {items.map((item) => (
            // keyは1件ごとの目印。ボタンは、押した商品だけを除いた一覧に変える
            <li key={___}>
              {item.name}
              <button onClick={() => setItems(items.___((other) => other.id !== item.id))}>買った</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}`}
              answer={`function App() {
  const [items, setItems] = React.useState([
    { id: 1, name: 'りんご' },
    { id: 2, name: '牛乳' },
  ]);
  const [name, setName] = React.useState('');

  function add(event) {
    event.preventDefault();
    if (name === '') return;
    // いまの一覧の後ろに、新しい商品を足す
    setItems([...items, { id: Date.now(), name }]);
    setName('');
  }

  return (
    <div>
      <form onSubmit={add}>
        <label>
          買う物 <input value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <button>足す</button>
      </form>
      {items.length === 0 ? (
        <p>ぜんぶ買いました</p>
      ) : (
        <ul>
          {items.map((item) => (
            // keyは1件ごとの目印。ボタンは、押した商品だけを除いた一覧に変える
            <li key={item.id}>
              {item.name}
              <button onClick={() => setItems(items.filter((other) => other.id !== item.id))}>買った</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}`}
              keywords={['[...items', 'key={item.id}', 'items.filter(']}
              hints={[
                '一覧の状態の名前はitemsです。...で中身を写すと、元の一覧を書き換えずに足せます',
                'keyには、並び順が変わっても同じ商品を指す値を使います。商品にはidがあります',
                '条件に合う物だけを残した新しい配列を作るメソッドは、filterです',
              ]}
            />
            {CHECKS.map(({ review, ...quiz }) => (
              <div key={review}>
                <Quiz {...quiz} />
                <p className="-mt-3 text-sm text-foreground/80">
                  復習するページ: <StepLink to={review} />
                </p>
              </div>
            ))}
          </section>

          {/* セクション 3: 次に学ぶべきこと */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">次に学ぶべきこと</h2>
            <p className="text-foreground/80 mb-4 leading-relaxed">
              基礎を確認した段階で、どの方向に深めていくかを選びましょう。
              すべてを同時に学ぶ必要はありません。自分のやりたいことに近いものから始めてください。
            </p>

            <div className="space-y-4">
              <div className="rounded-lg border border-border p-5">
                <h3 className="font-bold text-foreground mb-2">1. 状態管理を深める</h3>
                <p className="text-sm text-foreground/80 leading-relaxed mb-3">
                  アプリが大きくなると、コンポーネント間の状態共有が課題になります。
                  グローバルな状態管理の仕組みを学びましょう。
                </p>
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">Zustand</span>
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">Jotai</span>
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">React Context（深掘り）</span>
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">TanStack Query</span>
                </div>
              </div>

              <div className="rounded-lg border border-border p-5">
                <h3 className="font-bold text-foreground mb-2">2. テストを書く</h3>
                <p className="text-sm text-foreground/80 leading-relaxed mb-3">
                  品質の高いコードを書くために、テストの基礎を学びましょう。
                  コンポーネントのテストができると、安心してリファクタリングできます。
                </p>
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">Vitest</span>
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">React Testing Library</span>
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">Playwright</span>
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">Storybook</span>
                </div>
              </div>

              <div className="rounded-lg border border-border p-5">
                <h3 className="font-bold text-foreground mb-2">3. データベースと認証</h3>
                <p className="text-sm text-foreground/80 leading-relaxed mb-3">
                  フルスタックアプリを作るために、データベースと認証の仕組みを学びましょう。
                  Next.js と相性の良いツールが揃っています。
                </p>
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">Prisma</span>
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">Drizzle ORM</span>
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">Better Auth</span>
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">Auth.js（旧NextAuth.js）</span>
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">Supabase</span>
                </div>
              </div>

              <div className="rounded-lg border border-border p-5">
                <h3 className="font-bold text-foreground mb-2">4. アニメーションと UX</h3>
                <p className="text-sm text-foreground/80 leading-relaxed mb-3">
                  デザイナーの強みを活かして、より洗練された UI を作りましょう。
                  アニメーションやマイクロインタラクションでユーザー体験を向上させます。
                </p>
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">Motion</span>
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">CSS Animations</span>
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">View Transitions API</span>
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">Lottie</span>
                </div>
              </div>

              <div className="rounded-lg border border-border p-5">
                <h3 className="font-bold text-foreground mb-2">5. アクセシビリティ</h3>
                <p className="text-sm text-foreground/80 leading-relaxed mb-3">
                  すべてのユーザーが使いやすい UI を目指しましょう。
                  アクセシビリティはデザインの品質を示す重要な指標です。
                </p>
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">WAI-ARIA</span>
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">キーボード操作</span>
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">スクリーンリーダー</span>
                  <span className="text-xs bg-muted text-foreground/80 px-2 py-0.5 rounded-full">Radix UI</span>
                </div>
              </div>
            </div>
          </section>

          {/* セクション 4: 実践プロジェクトのアイデア */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">実践プロジェクトのアイデア</h2>
            <p className="text-foreground/80 mb-4 leading-relaxed">
              学んだ知識を定着させるために、実際にプロジェクトを作りましょう。
              ポートフォリオにも使えるプロジェクトのアイデアを紹介します。
            </p>

            <div className="space-y-4">
              <div className="rounded-lg border border-border p-5">
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 text-2xl">&#128196;</span>
                  <div>
                    <h3 className="font-bold text-foreground mb-1">ポートフォリオサイト</h3>
                    <p className="text-sm text-foreground/80 leading-relaxed mb-2">
                      自分の作品を紹介するサイト。Next.js のメタデータ API で SEO 対策し、Vercel にデプロイ。
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">Next.js</span>
                      <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">Tailwind</span>
                      <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">Motion</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-border p-5">
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 text-2xl">&#128221;</span>
                  <div>
                    <h3 className="font-bold text-foreground mb-1">ブログサイト</h3>
                    <p className="text-sm text-foreground/80 leading-relaxed mb-2">
                      MDX でコンテンツを管理するブログ。動的メタデータと OG 画像の自動生成にチャレンジ。
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full">MDX</span>
                      <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full">generateMetadata</span>
                      <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full">OG画像生成</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-border p-5">
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 text-2xl">&#128736;</span>
                  <div>
                    <h3 className="font-bold text-foreground mb-1">タスク管理アプリ</h3>
                    <p className="text-sm text-foreground/80 leading-relaxed mb-2">
                      Server Actions でデータを操作する TODO アプリ。認証を追加してユーザーごとのデータ管理を実装。
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <span className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">Server Actions</span>
                      <span className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">Prisma</span>
                      <span className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">Better Auth</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-border p-5">
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 text-2xl">&#127912;</span>
                  <div>
                    <h3 className="font-bold text-foreground mb-1">デザインシステムのドキュメントサイト</h3>
                    <p className="text-sm text-foreground/80 leading-relaxed mb-2">
                      自分のコンポーネントライブラリのドキュメントを Next.js で構築。Storybook との連携も。
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <span className="text-xs bg-orange-50 text-orange-700 px-2 py-0.5 rounded-full">shadcn/ui</span>
                      <span className="text-xs bg-orange-50 text-orange-700 px-2 py-0.5 rounded-full">Storybook</span>
                      <span className="text-xs bg-orange-50 text-orange-700 px-2 py-0.5 rounded-full">MDX</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <InfoBox type="success" title="まずは小さく始めよう">
              <p>
                最初から完璧なアプリを作る必要はありません。
                まずはシンプルな 1 ページのサイトから始めて、少しずつ機能を追加していきましょう。
                「動くもの」を作ることが一番の学習です。
              </p>
            </InfoBox>
          </section>

          {/* セクション 5: おすすめリソース */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">おすすめの学習リソース</h2>

            <div className="space-y-4">
              <div className="rounded-lg border border-border p-5">
                <h3 className="font-bold text-foreground mb-2">公式ドキュメント</h3>
                <ul className="space-y-2 text-sm text-foreground/80">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span><strong>React 公式</strong>: react.dev - チュートリアルとリファレンス</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span><strong>Next.js 公式</strong>: nextjs.org/docs - App Router のドキュメント</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span><strong>Tailwind CSS 公式</strong>: tailwindcss.com/docs - クラスのリファレンス</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span><strong>TypeScript 公式</strong>: typescriptlang.org - ハンドブック</span>
                  </li>
                </ul>
              </div>

              <div className="rounded-lg border border-border p-5">
                <h3 className="font-bold text-foreground mb-2">学習コース</h3>
                <ul className="space-y-2 text-sm text-foreground/80">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span><strong>Next.js Learn</strong>: nextjs.org/learn - 公式のインタラクティブチュートリアル（無料）</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span><strong>Total TypeScript</strong>: totaltypescript.com - TypeScript を深く学ぶ</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span><strong>Josh W Comeau のブログ</strong>: joshwcomeau.com - CSS と React の深い解説</span>
                  </li>
                </ul>
              </div>

              <div className="rounded-lg border border-border p-5">
                <h3 className="font-bold text-foreground mb-2">コミュニティ</h3>
                <ul className="space-y-2 text-sm text-foreground/80">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span><strong>Zenn</strong>: zenn.dev - 日本語の技術記事プラットフォーム</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span><strong>X (Twitter)</strong>: Next.js や React のコアチームをフォロー</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span><strong>Discord</strong>: Next.js、Tailwind CSS の公式 Discord</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span><strong>connpass</strong>: 日本のフロントエンド勉強会やイベント</span>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* セクション 6: デザイナー × エンジニアの価値 */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">デザイナー × エンジニアの価値</h2>
            <p className="text-foreground/80 mb-4 leading-relaxed">
              デザインとエンジニアリングの両方を理解するあなたは、非常に価値の高い存在です。
            </p>

            <div className="grid gap-4 md:grid-cols-2 mb-6">
              <div className="rounded-lg border border-border p-5">
                <h3 className="font-bold text-foreground mb-3">デザイナーの強み</h3>
                <ul className="space-y-2 text-sm text-foreground/80">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span>美しい UI を直接コードで実現できる</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span>エンジニアとの対話がスムーズになる</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span>技術的制約を理解した現実的なデザインができる</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span>プロトタイプを素早く作れる</span>
                  </li>
                </ul>
              </div>
              <div className="rounded-lg border border-border p-5">
                <h3 className="font-bold text-foreground mb-3">活躍できるフィールド</h3>
                <ul className="space-y-2 text-sm wrap-anywhere text-foreground/80">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span>デザインエンジニア / フロントエンドエンジニア</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span>フリーランスでの Web サイト制作</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span>デザインシステムの構築・運用</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">&#9679;</span>
                    <span>自分のプロダクトの開発</span>
                  </li>
                </ul>
              </div>
            </div>

            <CodeBlock
              code={`// あなたのこれからの開発テンプレート
// Next.js + Tailwind CSS + TypeScript

npx create-next-app@latest my-new-project \\
  --typescript \\
  --tailwind \\
  --app \\
  --src-dir \\
  --import-alias "@/*"

cd my-new-project

# shadcn/ui を追加（お好みで）
npx shadcn@latest init

# 開発開始！
npm run dev

# さあ、次のプロジェクトを始めましょう！`}
              language="bash"
              title="次のプロジェクトを始めるコマンド"
            />
          </section>

          {/* セクション 7: 最後に */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">最後に</h2>

            <div className="rounded-xl border border-primary/30 bg-gradient-to-br from-primary/5 to-violet-500/5 p-8 text-center">
              <p className="text-lg text-foreground leading-relaxed mb-4">
                STEP 1からSTEP 56までの学習、おめでとうございます。
              </p>
              <p className="text-foreground/80 leading-relaxed mb-4">
                React と Next.js の基礎を一通り学び、アプリケーションを作ってデプロイする力が身につきました。
                ここからは「自分で作りたいもの」を起点に学習を続けてください。
              </p>
              <p className="text-foreground/80 leading-relaxed mb-4">
                分からないことに出会ったら、それは成長のチャンスです。
                公式ドキュメントを読み、コミュニティで質問し、コードを書き続けてください。
              </p>
              <p className="text-lg font-bold text-foreground">
                デザインの力とコードの力を組み合わせて、よいプロダクトを作ってください。
              </p>
            </div>

            <InfoBox type="success" title="学びを続けるためのヒント">
              <p>
                <strong>毎日少しずつ</strong>: 1日30分でもコードを書く習慣を作りましょう。<br />
                <strong>アウトプットする</strong>: 学んだことを Zenn や X で発信すると理解が深まります。<br />
                <strong>人に教える</strong>: 誰かに教えることが最高の学習方法です。<br />
                <strong>完璧を求めない</strong>: 動くコードを書いてから改善する。これが最速の成長法です。
              </p>
            </InfoBox>
          </section>
        </div>

        {/* ReferenceLinks */}
          <section>
            <ReferenceLinks
              links={[
                {
                  title: 'React 公式ドキュメント',
                  url: 'https://ja.react.dev/',
                  description: 'React の学習と API リファレンス',
                },
                {
                  title: 'Next.js 公式ドキュメント',
                  url: 'https://nextjs.org/docs',
                  description: 'Next.js の包括的なガイド',
                },
                {
                  title: 'TypeScript 公式ドキュメント',
                  url: 'https://www.typescriptlang.org/docs/',
                  description: 'TypeScript のハンドブックとリファレンス',
                },
              ]}
            />
          </section>

        <PageNavigation />
      </div>
    </div>
  );
}
