import { Link } from "wouter";
import {
  ArrowRight,
  BookOpen,
  Globe,
  Syringe,
  DoorOpen,
  KeyRound,
  Workflow,
  Eye,
  Wrench,
  FlaskConical,
  Scale,
  Laptop,
  MonitorCheck,
  SquarePen,
} from "lucide-react";
import PageSources from "@/components/PageSources";

const sectionCards = [
  {
    number: 1,
    title: "はじめに",
    steps: "STEP 1-3",
    description:
      "脆弱性がどこで生まれるかの全体像、OWASP Top 10:2025の地図、手を動かす前に押さえる法律と倫理。",
    href: "/security/intro/overview",
    icon: <BookOpen className="w-6 h-6" />,
  },
  {
    number: 2,
    title: "Webの仕組みと境界",
    steps: "STEP 4-5",
    description:
      "HTTPとCookieとセッション、オリジンとサイト。攻撃と防御の両方が前提にする仕組みを先に押さえる。",
    href: "/security/basics/http-session",
    icon: <Globe className="w-6 h-6" />,
  },
  {
    number: 3,
    title: "入力が命令になる",
    steps: "STEP 6-8",
    description:
      "SQLインジェクション、XSS、OSコマンドインジェクション。値として渡したつもりの入力が、別の解釈器で命令として読まれる。",
    href: "/security/injection/sql-injection",
    icon: <Syringe className="w-6 h-6" />,
  },
  {
    number: 4,
    title: "境界を越える",
    steps: "STEP 9-12",
    description:
      "認可の欠落（IDOR）、パストラバーサル、CSRF、SSRF。誰が、どこへ、何を頼めるかの線引きが崩れる。",
    href: "/security/access/idor",
    icon: <DoorOpen className="w-6 h-6" />,
  },
  {
    number: 5,
    title: "認証とセッション",
    steps: "STEP 13-15",
    description:
      "セッション固定、JWTの検証、パスワードの保存。「この人は誰か」を確かめる仕組みの壊れ方。",
    href: "/security/auth/session",
    icon: <KeyRound className="w-6 h-6" />,
  },
  {
    number: 6,
    title: "作る過程と運用",
    steps: "STEP 16-19",
    description:
      "依存関係とCI、AIとプロンプトインジェクション、ログと例外処理、設計から運用まで。コードの外側にある攻撃面。",
    href: "/security/ops/supply-chain",
    icon: <Workflow className="w-6 h-6" />,
  },
];

/** 教材に出てくるコードの3つの種類。どこで書くのか、手元の準備が要るのかを先に示す */
const codeKinds = [
  {
    icon: <BookOpen className="w-5 h-5" />,
    title: "読むためのコード例",
    where: "本文の中",
    body: "仕組みを説明するための抜粋。実行も入力もしない",
  },
  {
    icon: <SquarePen className="w-5 h-5" />,
    title: "演習のエディタ",
    where: "このサイトの中",
    body: "模擬サーバーのコードをここで書き換え、テストを実行する。インストール不要",
  },
  {
    icon: <Laptop className="w-5 h-5" />,
    title: "自分のプロジェクトで使う例",
    where: "自分の開発環境",
    body: "設定やライブラリの使い方。演習には不要で、手元に入れるときの参考",
  },
];

const labSteps = [
  {
    icon: <Eye className="w-5 h-5" />,
    title: "観察する",
    body: "教材の入力例を選んで模擬ブラウザから送り、サーバーの中でSQL文やコマンドがどう変わったかを見る。",
  },
  {
    icon: <Wrench className="w-5 h-5" />,
    title: "直す",
    body: "演習の下にあるエディタで、模擬サーバーのコードを書き換える。同じ入力を送り直して変化を見る。",
  },
  {
    icon: <FlaskConical className="w-5 h-5" />,
    title: "テストで確かめる",
    body: "攻撃の変形と正規の利用の両方をテストで流す。素朴な直し方は変形のテストで落ちる。",
  },
];

export default function SecurityHome() {
  return (
    <div className="min-h-screen bg-background">
      <section className="pt-20 pb-16 px-4 md:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-block px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
            <span className="text-primary font-medium text-sm">
              防御を書けるようになるための演習
            </span>
          </div>
          <h1 className="text-5xl md:text-6xl font-sans font-bold text-foreground mb-6 leading-tight">
            Webセキュリティ入門
          </h1>
          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
            このマニュアルでは、架空の通販サイトを舞台にした模擬環境で、代表的な攻撃が成立する仕組みをサーバーの中から観察し、
            コードを直してテストで防御を確かめます。対象は、Webアプリを書いたことがあり、セキュリティを体系立てて学ぶのは初めての人から、
            レビューで指摘できるようになりたい中級の人までです。
          </p>
          <Link
            href="/security/intro/overview"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity"
          >
            学習を始める
            <ArrowRight size={20} />
          </Link>
        </div>
      </section>

      <section className="py-12 px-4 md:px-8">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-sans font-bold text-center text-foreground mb-4">
            必要なものはブラウザだけ
          </h2>
          <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground mb-8">
            <MonitorCheck size={16} aria-hidden="true" />
            演習はこのサイトの中で完結します。コードには次の3種類があり、本文では上に種類を示します
          </p>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {codeKinds.map((kind) => (
              <li
                key={kind.title}
                className="bg-card border border-border rounded-xl p-5"
              >
                <div className="flex items-center gap-2 mb-2 text-primary">
                  {kind.icon}
                  <span className="text-sm font-semibold">{kind.title}</span>
                </div>
                <p className="text-xs font-medium text-foreground mb-1">
                  {kind.where}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {kind.body}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="py-12 px-4 md:px-8">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-sans font-bold text-center text-foreground mb-10">
            演習の進め方
          </h2>
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {labSteps.map((step, i) => (
              <li
                key={step.title}
                className="bg-card border border-border rounded-xl p-6"
              >
                <div className="flex items-center gap-2 mb-3 text-primary">
                  {step.icon}
                  <span className="text-sm font-semibold">
                    {i + 1}. {step.title}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
          <p className="text-sm text-muted-foreground leading-relaxed mt-6 max-w-3xl mx-auto">
            演習の通信は、すべてこのページの中の模擬環境（ブラウザ内のWeb
            Worker）で完結します。ドメインは予約済みの .example
            だけを使い、実在のサイトには何も送りません。模擬ブラウザはページ内のスクリプトを実行せず、「実際のブラウザならここでスクリプトが動く」という印で示します。
          </p>
        </div>
      </section>

      <section className="py-12 px-4 md:px-8">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-sans font-bold text-center text-foreground mb-10">
            カリキュラム
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {sectionCards.map((card) => (
              <Link key={card.number} href={card.href} className="group block">
                <div className="bg-card border border-border rounded-xl p-6 hover:shadow-sm transition-shadow h-full">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                      <span className="text-primary-foreground font-sans font-bold text-sm">
                        {card.number}
                      </span>
                    </div>
                    <div className="text-primary">{card.icon}</div>
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-1 group-hover:text-primary transition-colors">
                    {card.title}
                  </h3>
                  <p
                    className="text-xs text-primary font-medium mb-2"
                    style={{ fontSize: 13 }}
                  >
                    {card.steps}
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {card.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="py-8 px-4 md:px-8">
        <div className="max-w-3xl mx-auto bg-card border border-border rounded-xl p-6">
          <h3 className="flex items-center gap-2 text-sm font-bold text-foreground mb-3">
            <Scale size={16} aria-hidden="true" />
            演習の前に
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            このマニュアルで観察する入力を、自分が管理していないサイトや、明示の許可を得ていない環境で試すことは、不正アクセス禁止法などに触れるおそれがあります。
            演習はこのページの模擬環境の中で行い、学んだことは自分のコードを守るために使ってください。詳しくは
            <Link
              href="/security/intro/law-ethics"
              className="text-primary underline underline-offset-2 mx-1"
            >
              法律と倫理
            </Link>
            のページで扱います。
          </p>
        </div>
      </section>

      <section className="py-8 px-4 md:px-8">
        <div className="max-w-3xl mx-auto">
          <PageSources path="/security" />
        </div>
      </section>
    </div>
  );
}
