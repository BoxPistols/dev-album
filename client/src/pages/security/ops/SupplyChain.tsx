import InfoBox from "@/components/InfoBox";
import WhyNowBox from "@/components/WhyNowBox";
import PageNavigation from "@/components/PageNavigation";
import Quiz from "@/components/Quiz";
import LineReview from "@/features/security/ui/LineReview";
import {
  Code,
  DefenseList,
  ExampleCode,
  PageHeader,
  Section,
  TD_CLASS,
  TH_CLASS,
} from "@/features/security/ui/PageParts";

const INCIDENTS: { when: string; what: string; how: string; lesson: string }[] =
  [
    {
      when: "2024年3月",
      what: "xz-utils（圧縮ライブラリ）のバックドア（CVE-2024-3094）",
      how: "2021年から2年以上かけて共同メンテナーの立場を得た人物が、配布物に仕込んだ。性能の低下を調べていた開発者が発見した",
      lesson: "依存の評価には「誰が、何人で保守しているか」も入る",
    },
    {
      when: "2024年",
      what: "polyfill.ioのドメインの譲渡",
      how: "多くのサイトが <script src> で読み込んでいたドメインが別の会社に渡り、数か月のうちに攻撃の一部になった",
      lesson:
        "外部のスクリプトにはintegrity属性（SRI）を付けるか、自分で配信する",
    },
    {
      when: "2025年3月",
      what: "GitHub Actionsのtj-actions/changed-filesの侵害",
      how: "既存のバージョンのタグが悪意あるコミットへ付け替えられ、CIの秘密情報がログに出力された。23,000を超えるリポジトリが影響を受けた",
      lesson:
        "アクションはタグでなくコミットSHAで固定する。固定した先がさらに別のアクションをタグで呼んでいれば守れない",
    },
    {
      when: "2025年9月",
      what: "npmの人気パッケージの乗っ取りと、自己増殖するワーム（Shai-Hulud）",
      how: "メンテナーへのフィッシングで最大18個のパッケージにマルウェアが入った。同じ月に、盗んだ認証情報で他のパッケージへ自分を入れて再公開するワームが現れ、500を超えるパッケージに広がった",
      lesson:
        "メンテナーはフィッシングに耐える認証を使う。利用者は公開直後のバージョンを入れない",
    },
    {
      when: "2025年12月",
      what: "React Server Componentsの遠隔コード実行（CVE-2025-55182、CVSS 10.0）",
      how: "信頼できないデータのデシリアライズの欠陥。Server Functionを自分で書いていなくても、RSCに対応した構成なら影響を受けた。翌週以降もDoSなどの修正が続いた",
      lesson:
        "自分のコードが正しくても依存の欠陥で破られる。更新を数時間で出せる体制を持つ",
    },
    {
      when: "2026年3月",
      what: "axiosの悪意ある版（1.14.1と0.30.4）",
      how: "コードは変えず、悪意ある依存が1つ足された。入れた端末は完全に侵害されたものとして扱うよう求められた",
      lesson: "侵害された端末とは別の端末から、すべての秘密情報を入れ替える",
    },
    {
      when: "2026年5月",
      what: "TanStackのパッケージの侵害（42パッケージ・84バージョン）",
      how: "誰もフィッシングされず、トークンも盗まれていない。フォークからのPRがCIのキャッシュを汚し、後で正規のリリース処理がそれを使った",
      lesson:
        "信頼の異なるワークフロー間でキャッシュを共有しない。pull_request_targetで外部のコードを実行しない",
    },
  ];

export default function SupplyChain() {
  return (
    <div className="min-h-screen bg-background page-enter">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12">
        <PageHeader
          step={16}
          title="ソフトウェアサプライチェーン"
          lead={
            <p>
              アプリのコードの大部分は、自分で書いていない依存のライブラリです。さらにそれをビルドし配布するCIも、攻撃の入口になります。
              OWASP Top 10:2025は、この領域をA03 Software Supply Chain
              Failuresとして独立させました。このページでは2024〜2026年の事例から、利用する側と公開する側の対策を整理します。
            </p>
          }
        />

        <WhyNowBox
          tags={[
            "A03:2025",
            "lockfile",
            "SHA固定",
            "minimumReleaseAge",
            "Trusted Publishing",
          ]}
        >
          <p>
            依存を入れることは、その作者と、作者のアカウントと、配布の仕組みを、自分のコードと同じだけ信頼することです。
            近年の事例では、攻撃者は脆弱性を探すより、人気のある依存や開発者の端末・CIそのものを乗っ取る方向に移っています。
          </p>
        </WhyNowBox>

        <div className="space-y-12 mt-8">
          <Section title="事例">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-border">
                <thead>
                  <tr>
                    <th scope="col" className={TH_CLASS}>
                      いつ
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      何が
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      どうやって
                    </th>
                    <th scope="col" className={TH_CLASS}>
                      教訓
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {INCIDENTS.map((r) => (
                    <tr key={r.what}>
                      <td className={`${TD_CLASS} whitespace-nowrap`}>
                        {r.when}
                      </td>
                      <td className={TD_CLASS}>{r.what}</td>
                      <td className={TD_CLASS}>{r.how}</td>
                      <td className={TD_CLASS}>{r.lesson}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              Next.jsでは、ミドルウェアだけで認可を確かめる構成が、内部用のヘッダーを外部から送ることで飛ばされる欠陥（CVE-2025-29927）が2025年3月に公開され、2026年5月にも同じ系統のすり抜けが複数公開されました。
              どのアドバイザリも、回避策として「ページやデータ取得の側でも認可を確かめる」ことを挙げています。依存の欠陥は、自分の設計の弱いところを突いて表に出ます。
            </p>
          </Section>

          <Section title="どこが危ないか: CIの設定をレビューする">
            <LineReview
              title="GitHub Actionsのワークフローとpackage.json"
              intro="問題があると思う行を選び、答え合わせを押してください。行を選び直すと結果は消えます。"
              lines={[
                { text: "on:" },
                {
                  text: "  pull_request_target:",
                  risk: "フォークからのPRでも、本体のリポジトリの権限と秘密情報で動くトリガー。必要がなければ使わない",
                },
                { text: "jobs:" },
                { text: "  build:" },
                {
                  text: "    permissions: write-all",
                  risk: "ジョブの権限が広すぎる。必要な権限だけを列挙する（例: contents: read）",
                },
                { text: "    steps:" },
                {
                  text: "      - uses: actions/checkout@v4",
                  risk: "タグは後から付け替えられる。フルの長さのコミットSHAで固定する",
                },
                { text: "        with:" },
                {
                  text: "          ref: ${{ github.event.pull_request.head.sha }}",
                  risk: "pull_request_targetで、PRの（信頼できない）コードをチェックアウトして実行している。秘密情報とキャッシュに触れられる",
                },
                {
                  text: "      - run: npm install",
                  risk: "lockfileを強制しない。npm ciでlockfileどおりに入れる",
                },
                { text: "      - run: npm test" },
                { text: "        env:" },
                {
                  text: "          NPM_TOKEN: ${{ secrets.NPM_TOKEN }}",
                  risk: "テストの段階に、公開用の長期トークンを渡している。公開はTrusted Publishing（OIDC）で行い、長期トークンを持たない",
                },
                { text: "// package.json" },
                { text: '"scripts": { "postinstall": "node setup.js" },' },
                {
                  text: '"dependencies": { "@example/date-utils": "*" }',
                  risk: "バージョンの範囲が無制限。どのバージョンが入るかをlockfileに任せきりにせず、範囲を絞り、更新はレビューを通す",
                },
              ]}
            />
          </Section>

          <Section title="利用する側の対策">
            <DefenseList
              items={[
                <>
                  lockfileをコミットし、CIでは <Code>npm ci</Code> や{" "}
                  <Code>pnpm install --frozen-lockfile</Code>{" "}
                  でlockfileどおりに入れる
                </>,
                <>
                  公開直後のバージョンを入れない。pnpmの{" "}
                  <Code>minimumReleaseAge</Code>{" "}
                  やDependabotのcooldownで、公開から一定時間たったバージョンだけを候補にする。悪意あるバージョンの多くは公開から数時間で見つかって削除される
                </>,
                <>
                  インストール時のスクリプト（postinstallなど）を、許可したパッケージだけで動かす。npm
                  12は依存のスクリプトを既定で止め、<Code>npm install-scripts approve</Code>で許可した物だけを動かす
                </>,
                <>
                  GitHub
                  Actionsのアクションはコミットの完全なSHAで固定し、permissionsを最小にする
                </>,
                <>
                  外部のCDNから読むスクリプトにはintegrity
                  属性を付ける。利用者ごとに内容が変わる配信には付けられないので、自分で配信する
                </>,
                <>
                  依存の一覧（SBOM）を作り、脆弱性の公開を監視する。CISAのKEVカタログのように、実際に悪用されている脆弱性の一覧で優先順位を付ける
                </>,
                <>
                  開発者の端末に長期のトークンを置かない。侵害が疑われたら、別の端末からすべての秘密情報を入れ替える
                </>,
              ]}
            />
            <ExampleCode
              code={`# pnpm-workspace.yaml（minimumReleaseAgeはpnpm 10.16.0以降）
# 公開から1日（分単位）たっていないバージョンを入れない
# pnpm 11以降は書かなくても1440だが、合うバージョンが無いと新しい物を入れる
# 自分で書いておくと、合うバージョンが無いときは失敗して止まる
minimumReleaseAge: 1440
# インストール時のスクリプトを動かしてよい依存をtrueにする（pnpm 11以降はこの書き方だけ）
allowBuilds:
  esbuild: true`}
              language="yaml"
              title="pnpmの設定例"
              kind="project"
            />
          </Section>

          <Section title="公開する側の対策">
            <DefenseList
              items={[
                <>
                  パッケージの公開はTrusted
                  Publishing（OIDC）で行い、長く生きる公開用トークンを持たない
                </>,
                <>
                  メンテナーのアカウントはパスキーなどフィッシングに耐える認証で守る
                </>,
                <>
                  来歴の証明（provenance）を付けて公開し、どのリポジトリのどのワークフローで作られたかを検証できるようにする
                </>,
                <>
                  自分のパッケージの公開を監視する。TanStackの件では、侵害に最初に気づいたのは外部の研究者だった
                </>,
              ]}
            />
            <InfoBox type="info" title="1つの対策では足りない">
              TanStackの件はTrusted
              Publishingを使っていても起きました。ワークフローの中で動くコードなら、どれでも公開用の一時トークンを得られたためです。
              一方で事後の報告は、OIDCのおかげで被害の範囲の特定が速かったとも書いています。対策は「入れたら安全」ではなく、信頼の境界をどこに引いたかで評価します。
            </InfoBox>
          </Section>

          <Quiz
            question="依存の脆弱性の通知が届いた。アドバイザリの影響範囲は19.0.0〜19.2.0。自分のプロジェクトのpackage.jsonには ^19.1.0と書いてある。影響を受けるかを判断する方法として最も適切なものはどれか"
            options={[
              { label: "^19.1.0は範囲に入るので、影響を受ける" },
              { label: "19.1.0は19.0.0〜19.2.0に入るので、影響を受ける" },
              {
                label:
                  "lockfileかnpm lsで、実際に入っているバージョンを確かめる",
                correct: true,
              },
              { label: "最新のバージョンを入れれば確かめる必要はない" },
            ]}
            explanation="package.jsonの範囲は「入ってよいバージョン」の指定で、実際に入っているバージョンはlockfileが決めます。仕様の範囲と実際のバージョンがずれるのはよくあることです。間接的な依存として入っている場合もあるので、npm lsやpnpm whyで確かめます。"
          />
        </div>

        <PageNavigation />
      </div>
    </div>
  );
}
