import {
  Bot,
  Box,
  Boxes,
  Brain,
  Building2,
  ChartColumn,
  Cloud,
  Cpu,
  FlaskConical,
  Gamepad2,
  Globe,
  GraduationCap,
  LayoutDashboard,
  Palette,
  Puzzle,
  Server,
  ShoppingBag,
  Smartphone,
  Terminal,
  Video,
  type LucideIcon,
} from "lucide-react";
import type { ManualId } from "@/lib/navigation";
import data from "./trends.json";

type Language = keyof typeof data.languages.usage;
type Framework = keyof typeof data.frameworks.usage;
type Pushed = keyof typeof data.japan.people;

export interface StackGuide {
  /** 選ぶ対象の名前 */
  name: string;
  /** その技術が選ばれる理由 */
  why: string;
  /** この講座で、その技術を使う理由 */
  course: string;
  fields: {
    title: string;
    items: { icon: LucideIcon; title: string; text: string }[];
  };
  /** この技術が合う場面 */
  fits: { want: string; reason: string }[];
  /** 別の技術を選ぶ場面。hrefは、サイトの中にある講座 */
  others: {
    want: string;
    pick: string;
    href?: string;
    /** pickのうち、リンクにする部分。省くと全体 */
    linked?: string;
    reason: string;
  }[];
  /** 調査の値の推移。先頭が、色を付けて見せる技術 */
  usage?:
    | { of: "languages"; items: readonly [Language, ...Language[]] }
    | { of: "frameworks"; items: readonly [Framework, ...Framework[]] };
  /** 日本で書いている人数の変化。先頭が、色を付けて見せる言語 */
  japan?: readonly [Pushed, ...Pushed[]];
  /** npmの取得回数を比べる */
  npm?: boolean;
  /** 数字から言えることと、言えないこと */
  reading: string;
}

export const STACK_GUIDES = {
  go: {
    name: "Go",
    why: "Goは、たくさんの通信を同時に受け持つサーバーと、1つのファイルで配れる道具を作るために選ばれる言語です。同時に進める処理が文法に入っていて、覚える文法は少なめです。",
    course:
      "更新チェッカーは、いくつものサイトへ同時に取りに行き、できあがったら1つのファイルとして自分のPCに置きます。どちらも、Goに最初から入っている機能だけで作れます。",
    fields: {
      title: "使われている現場",
      items: [
        {
          icon: Cloud,
          title: "クラウドの土台",
          text: "DockerとKubernetesはGoで書かれています。Google Cloudを動かすソフトウェアにも使われています。",
        },
        {
          icon: Server,
          title: "Webサービスの裏側",
          text: "HTTPのサーバーが標準ライブラリにあり、APIや、サービスどうしをつなぐサーバーに使われます。",
        },
        {
          icon: Terminal,
          title: "コマンドラインの道具",
          text: "1つの実行ファイルになるので、相手のPCに何も入れてもらわずに配れます。",
        },
        {
          icon: Building2,
          title: "サービスの運用",
          text: "Googleでは、サービスの運用（SRE）と、大きなデータの処理にも使われています。",
        },
      ],
    },
    fits: [
      {
        want: "多くの通信を同時に受け持つサーバーやAPI",
        reason: "1つの処理を待つ間に、ほかの処理を進める書き方が短く済みます。",
      },
      {
        want: "社内や知り合いに配る道具",
        reason: "Windows・Mac・Linux向けのファイルを、1台のPCから作れます。",
      },
    ],
    others: [
      {
        want: "ブラウザの画面",
        pick: "TypeScriptとReact",
        href: "/react",
        reason: "画面の部品と、動きを確かめる道具がそろっています。",
      },
      {
        want: "データの分析、機械学習",
        pick: "Python",
        href: "/ai-ml",
        reason: "PyTorchなどの主なライブラリが、Python向けに作られています。",
      },
      {
        want: "小さな機器やOSの部品など、メモリーの使い方まで決めたいもの",
        pick: "Rust",
        href: "/rust",
        reason:
          "Goは、プログラムの実行中に、使い終わったメモリーを自動で片づけます（GC）。Rustは、いつ片づけるかを、実行する前に決めます。",
      },
      {
        want: "会員登録や管理画面のある業務アプリを、少ない人数で",
        pick: "Laravel（PHP）やRuby on Rails",
        reason:
          "ログイン・データベース・メールまで、最初から1つの枠組みにそろっています。Goでは、部品を選んで組み合わせます。",
      },
    ],
    usage: {
      of: "languages",
      items: ["Go", "Rust", "Java", "TypeScript", "Python"],
    },
    japan: ["Go", "Rust", "Java", "TypeScript", "Python"],
    reading:
      "Goを使う人は、2017年の4.2%から2026年の16.5%まで増えました。TypeScriptやPythonほど多くはなく、日本で書いた人の増え方も、この2つより小さめです。",
  },

  rust: {
    name: "Rust",
    why: "Rustは、C言語やC++で書かれてきた、速さの要る部分を書くために選ばれる言語です。メモリーの扱いの間違いを、実行する前にコンパイラが見つけます。",
    course:
      "明細アプリは、カードの明細をどこにも送らず、ブラウザの中だけで集計します。Rustは、ブラウザで動く形（wasm）にする道具がそろっていて、書いた集計をそのままページの中で動かせます。",
    fields: {
      title: "使われている現場",
      items: [
        {
          icon: Globe,
          title: "ブラウザとOS",
          text: "Firefoxの主な部分に使われています。Linuxのカーネルにも、Rustで書くための仕組みが入っています。",
        },
        {
          icon: Cpu,
          title: "組み込みの機器",
          text: "実行中にメモリーを片づける仕組み（GC）を持たないので、小さな機器でも動かせます。",
        },
        {
          icon: Terminal,
          title: "コマンドラインの道具",
          text: "起動が速く、1つのファイルで配れます。開発の道具や、サービスの運用にも使われます。",
        },
        {
          icon: Video,
          title: "音声・動画・検索",
          text: "音声や動画の解析と変換、検索エンジンなど、計算の量が多い処理に使われます。",
        },
      ],
    },
    fits: [
      {
        want: "速さとメモリーの使い方の両方を決めたい処理",
        reason:
          "メモリーをいつ片づけるかをコンパイラが決めるので、片づけのために処理が止まることがありません。",
      },
      {
        want: "ブラウザの中で重い計算をする部品",
        reason: "wasmにして、JavaScriptから関数として呼べます。",
      },
    ],
    others: [
      {
        want: "まず形にして、使ってもらいながら直す画面やサービス",
        pick: "TypeScriptとReact",
        href: "/react",
        reason:
          "Rustは、値の持ち主と貸し借りを決めながら書くので、最初の形になるまでに時間がかかります。",
      },
      {
        want: "通信が中心のサーバーを、チームで早く書き始める",
        pick: "Go",
        href: "/go",
        reason: "覚える文法が少なく、メモリーの片づけは言語に任せられます。",
      },
      {
        want: "データの分析、機械学習",
        pick: "Python",
        href: "/ai-ml",
        reason:
          "使えるライブラリの数が違います。遅い部分だけをRustで書き、Pythonから呼ぶ方法もあります。",
      },
    ],
    usage: {
      of: "languages",
      items: ["Rust", "Go", "C++", "TypeScript", "Python"],
    },
    japan: ["Rust", "Go", "C++", "TypeScript", "Python"],
    reading:
      "Rustを使う人は、2019年の3.2%から2026年の18.0%まで増え、Goを少し上回りました。日本で公開のリポジトリに書いた人も、3年で3.4倍です。仕事と趣味の両方を含む数なので、求人の多さは表しません。",
  },

  "laravel-rust": {
    name: "Laravel Rust",
    why: "Laravel Rustは、PHPのLaravelと同じ組み立て方で、RustのWebアプリを作る枠組みです。ルート・データベース・キュー・テストが1つにそろっているので、部品を選ぶところから始めずに済みます。",
    course:
      "顧客管理のような業務アプリには、登録と編集の画面、入力の確かめ、一覧のページ送りが要ります。そのひとそろいが、本番まで通して作れるかを確かめます。",
    fields: {
      title: "いまの位置づけ",
      items: [
        {
          icon: FlaskConical,
          title: "採用例はこれから",
          text: "公開されて間もないベータです。現場での採用例は、このページを書いた2026年12月の時点では確かめられていません。",
        },
        {
          icon: Building2,
          title: "手本はPHPのLaravel",
          text: "Webの技術を聞いた質問では、答えた人の7.6%がPHPのLaravelを使いました。考え方と用語は、ここから来ています。",
        },
        {
          icon: Boxes,
          title: "土台はAxum",
          text: "通信を受ける部分は、RustのAxumの上に作られています。Axumの部品は、そのまま使えます。",
        },
      ],
    },
    fits: [
      {
        want: "Laravelの経験を生かして、Rustを試す",
        reason:
          "ルートやモデルの考え方が同じなので、知っている形に当てはめながらRustを覚えられます。",
      },
      {
        want: "社内で使う小さなアプリでの試作",
        reason:
          "バージョンが上がって書き方が変わっても、直す範囲が小さく済みます。",
      },
    ],
    others: [
      {
        want: "すぐに本番で使い、何年も保守する業務アプリ",
        pick: "Laravel（PHP）",
        reason:
          "長く使われていて、情報が多くあります。Laravel Rustは、1.0より前は書き方や設定が変わることがあります。",
      },
      {
        want: "画面を持たない、小さなAPI",
        pick: "AxumやGo",
        href: "/go",
        linked: "Go",
        reason: "要る部品だけを足せば済み、枠組みの決まりを覚えずに書けます。",
      },
      {
        want: "画面の動きが中心のWebアプリ",
        pick: "Next.js",
        href: "/react/nextjs-basics/what-is-nextjs",
        reason: "画面とサーバーの処理を、TypeScriptだけで書けます。",
      },
    ],
    usage: { of: "languages", items: ["Rust", "PHP"] },
    japan: ["Rust", "PHP"],
    reading:
      "Laravel Rustは公開されたばかりで、調査にまだ項目がありません。代わりに、土台のRustと、元のLaravelを書くPHPを並べます。2026年は、どちらも18%前後です。",
  },

  react: {
    name: "React",
    why: "Reactは、画面を部品に分け、状態が変わった部分を書き直すライブラリです。同じ部品を多くの画面で使い回すアプリと、部品をチームで管理したい現場で選ばれます。",
    course:
      "この講座は、部品を1つ作るところから、Next.jsでの公開、Storybookでの部品の管理まで進みます。このサイトの画面も、Reactで作っています。",
    fields: {
      title: "使われている現場",
      items: [
        {
          icon: LayoutDashboard,
          title: "操作の多いWebアプリ",
          text: "管理画面、予約、チャットなど、入力のたびに画面のあちこちが変わるものに使われます。",
        },
        {
          icon: ShoppingBag,
          title: "検索から読まれるサイト",
          text: "Next.jsを使うと、サーバーで作ったHTMLを先に送れます。通販や記事のサイトに向きます。",
        },
        {
          icon: Smartphone,
          title: "スマートフォンのアプリ",
          text: "React NativeとExpoを使うと、同じ書き方でiPhoneとAndroidのアプリを作れます。",
        },
        {
          icon: Puzzle,
          title: "いまあるサイトの一部分",
          text: "全部を書き直さなくても、1ページや1つの部品だけをReactにできます。",
        },
      ],
    },
    fits: [
      {
        want: "同じ部品を、何十もの画面で使う",
        reason: "部品を1か所で直すと、使っているすべての画面に反映されます。",
      },
      {
        want: "Webとスマートフォンの両方を、同じチームで作る",
        reason: "部品と状態の考え方を、どちらでも使えます。",
      },
    ],
    others: [
      {
        want: "文章を読むだけのサイト",
        pick: "HTMLとCSS、またはAstro",
        reason:
          "動く部分が少なければ、JavaScriptをほとんど送らずに済み、表示が速くなります。",
      },
      {
        want: "いまあるHTMLに、小さな動きを足す",
        pick: "Vue",
        href: "/vue",
        reason:
          "ビルドの準備をせず、スクリプトを1つ読み込むだけで始められます。",
      },
      {
        want: "画面の切り替えも通信も、公式の部品でそろえたい",
        pick: "Angular",
        reason:
          "Reactは画面を描く部分だけなので、ほかは自分で選ぶか、Next.jsに任せます。",
      },
    ],
    usage: {
      of: "frameworks",
      items: ["React", "jQuery", "Vue.js", "Angular", "Svelte"],
    },
    japan: ["TypeScript", "JavaScript", "Python", "PHP"],
    reading:
      "画面を作る技術の中では、Reactを使う人がいちばん多く、2026年は41.5%です。2021年からは4割前後で、急に増えてはいません。Reactと一緒に使うTypeScriptは、日本でも増えています。",
  },

  vue: {
    name: "Vue",
    why: "Vueは、HTMLに近い書き方で画面を組み立てる枠組みです。スクリプト1つから始めて、必要になった分だけ広げられるので、いまあるサイトを少しずつ変えたい現場で選ばれます。",
    course:
      "この講座は、Vueの部品から始め、画面の切り替えと状態の管理を公式の部品で足し、Nuxtでサーバーまで広げます。はじめから、TypeScriptを使うプロジェクトを作って進めます。",
    fields: {
      title: "使われている現場",
      items: [
        {
          icon: Puzzle,
          title: "いまあるサイトへの追加",
          text: "サーバーが作ったHTMLに、検索や絞り込みなどの動きを足せます。ビルドの準備は要りません。",
        },
        {
          icon: LayoutDashboard,
          title: "操作の多いWebアプリ",
          text: "画面の切り替え、開発の道具、テストの部品が、公式でそろっています。",
        },
        {
          icon: Globe,
          title: "検索から読まれるサイト",
          text: "Nuxtを使うと、サーバーで作ったHTMLを先に送ったり、前もって作っておいたりできます。",
        },
        {
          icon: Building2,
          title: "公式が挙げる採用例",
          text: "Wikimedia財団、GitLab、Zoom、NASAなどが挙げられています。",
        },
      ],
    },
    fits: [
      {
        want: "HTMLとCSSを書く人が、そのまま動きも書く",
        reason:
          "テンプレートがHTMLの形なので、見慣れた書き方から始められます。",
      },
      {
        want: "画面の切り替えと状態の管理を、公式の部品でそろえる",
        reason: "Vue RouterとPiniaがあり、選ぶ手間が減ります。",
      },
    ],
    others: [
      {
        want: "スマートフォンのアプリまで、同じ書き方で作る",
        pick: "React",
        href: "/react",
        reason:
          "React Nativeがあります。Vueでは、Ionicなど別の枠組みと組み合わせます。",
      },
      {
        want: "使っている人の多さと、部品の種類を優先する",
        pick: "React",
        href: "/react",
        reason: "調査では、Vueの2倍以上の人が使っています。",
      },
      {
        want: "文章を読むだけのサイト",
        pick: "VitePressやAstro",
        reason:
          "どちらもHTMLを前もって作ります。VitePressはVueの公式の道具で、Astroは動く部分だけにVueを使えます。",
      },
    ],
    usage: {
      of: "frameworks",
      items: ["Vue.js", "React", "jQuery", "Angular", "Svelte"],
    },
    japan: ["Vue", "TypeScript", "JavaScript", "PHP"],
    reading:
      "Vueを使う人は、2020年から15〜19%の間で、大きく増えも減りもしていません。日本でVueのあるリポジトリに書いた人は、3年で2.3倍です。",
  },

  threejs: {
    name: "Three.js",
    why: "Three.jsは、ブラウザで3Dを描くためのライブラリです。ブラウザの描画の機能（WebGL）を直接書くと長くなる処理を、カメラ・形・光の部品で書けます。見る人は、アプリを入れずにURLを開くだけです。",
    course:
      "この講座は、立方体を1つ置くところから、ゲーム、データの3D表示、海の表現まで進みます。途中で、Reactの部品として組み立てるReact Three Fiberも扱います。",
    fields: {
      title: "使われる場面",
      items: [
        {
          icon: Box,
          title: "商品や建物を回して見せる",
          text: "写真では伝わりにくい形や大きさを、読む人が自分で向きを変えて確かめられます。",
        },
        {
          icon: ChartColumn,
          title: "データの3D表示",
          text: "地形、都市、体の中など、もともと立体のデータを見せるときに使います。",
        },
        {
          icon: Gamepad2,
          title: "ブラウザのゲームと展示",
          text: "インストールの要らないゲーム、イベントやポートフォリオのページに使います。",
        },
      ],
    },
    fits: [
      {
        want: "Webページの中に、触れる3Dを置く",
        reason:
          "HTMLの画面と同じページに置け、Reactの部品とも組み合わせられます。",
      },
      {
        want: "見た目を、自分で細かく決める",
        reason:
          "形・質感・光・カメラを1つずつ指定でき、描き方を自分で書くこともできます。",
      },
    ],
    others: [
      {
        want: "棒グラフや折れ線グラフ",
        pick: "SVGやD3",
        reason: "3Dにすると、奥の値が読みにくくなります。",
      },
      {
        want: "2Dのゲームや演出",
        pick: "PixiJS、またはp5.js",
        href: "/p5js",
        linked: "p5.js",
        reason: "2Dの絵や動きを、カメラや光を用意せずに書けます。",
      },
      {
        want: "物理の計算やステージの編集までそろえてゲームを作る",
        pick: "UnityやGodot",
        reason:
          "Three.jsには、物理の計算と、ステージを並べる編集画面がありません。別のライブラリや道具を足します。",
      },
      {
        want: "ボタンや見出しの、ちょっとした動き",
        pick: "CSSのアニメーション",
        reason:
          "ライブラリを読み込まずに済み、スマートフォンでも軽く動きます。",
      },
    ],
    npm: true,
    reading:
      "3Dのライブラリは、使用率の調査に項目がありません。代わりに、npmから取得された回数を並べます。テストの自動実行などによる取得も数えるので、人数ではありません。2026年はその回数が急に増えたため、差の大きさではなく、並び順だけを見てください。",
  },

  p5js: {
    name: "p5.js",
    why: "p5.jsは、コードで絵を描くことを、始めやすくするためのライブラリです。図形・色・乱数・マウス・カメラを、短い名前の関数で使えます。部品の組み立てや設定より先に、絵づくりへ入れます。",
    course:
      "この講座の目標は、自分の作品を1つ公開することです。準備の少なさと、試してすぐ見られる速さを優先して、p5.jsを選んでいます。",
    fields: {
      title: "使われる場面",
      items: [
        {
          icon: GraduationCap,
          title: "授業とワークショップ",
          text: "公式が、アーティスト・デザイナー・教える人・初めての人に向けて作っています。",
        },
        {
          icon: Palette,
          title: "作品と展示",
          text: "音やカメラに反応する絵、毎回違う形になる作品などに使います。",
        },
        {
          icon: FlaskConical,
          title: "動きの試作",
          text: "本番の作り方を決める前に、動きや模様を短いコードで試せます。",
        },
      ],
    },
    fits: [
      {
        want: "初めてのプログラミングで、目に見えるものを作る",
        reason: "ブラウザのエディタで、何も入れずに始められます。",
      },
      {
        want: "規則と偶然から、模様や動きを作る",
        reason: "乱数・ノイズ・色の関数が、最初から入っています。",
      },
    ],
    others: [
      {
        want: "多くの絵を速く動かす、仕事の2D表現",
        pick: "PixiJS",
        reason: "GPUで2Dを描くことに絞ったライブラリです。",
      },
      {
        want: "商品や空間の3D",
        pick: "Three.js",
        href: "/threejs",
        reason:
          "p5.jsでも3Dは描けますが、光・材質・模型の部品はThree.jsにそろっています。",
      },
      {
        want: "入力や一覧のあるWebアプリ",
        pick: "React",
        href: "/react",
        reason:
          "p5.jsでも入力欄は作れますが、入力の確かめや画面の切り替えの仕組みはありません。",
      },
      {
        want: "データを正しく読み取るグラフ",
        pick: "SVGやD3",
        reason:
          "目盛りと軸を作る部品があり、文字も読み上げソフトに伝えられます。",
      },
    ],
    reading:
      "開発者の使用率の調査には、p5.jsの項目がありません。仕事での需要で選ぶより、作品づくり、授業、試作のために選ぶ道具です。ここで覚える座標・乱数・ベクトルは、Three.jsやゲームの開発でも使います。",
  },

  "ai-ml": {
    name: "Python",
    why: "AIと機械学習では、ほとんどの場面でPythonを使います。計算の速い部分はCやC++で書かれたライブラリに任せ、組み立てと試行錯誤を短いコードで進められるためです。",
    course:
      "この講座の前半は、Pythonでデータを整え、機械学習のモデルを作り、LLMの運用までを扱います。後半のJevの章は、AIの判定をアプリに組み込むので、主にTypeScriptで書きます。",
    fields: {
      title: "使われている現場",
      items: [
        {
          icon: Brain,
          title: "モデルの開発",
          text: "PyTorchやscikit-learnは、Pythonのライブラリとして公開されています。",
        },
        {
          icon: ChartColumn,
          title: "データの分析",
          text: "Jupyter Notebookを使うと、コードと、表やグラフの結果を1つの画面に並べて進められます。",
        },
        {
          icon: Bot,
          title: "AIを使うサービスのAPI",
          text: "Webの技術を聞いた質問では、FastAPIを使った人が2024年の9.9%から2026年の18.5%に増えました。",
        },
        {
          icon: Terminal,
          title: "手作業の自動化",
          text: "ファイル名の付け替えや、文字の置き換えなど、くり返す作業を短いコードにできます。",
        },
      ],
    },
    fits: [
      {
        want: "データを見ながら、試して直す",
        reason: "1行ずつ動かして、途中の結果を確かめられます。",
      },
      {
        want: "公開されているモデルを動かす",
        reason: "配布されている手順の多くが、Pythonで書かれています。",
      },
    ],
    others: [
      {
        want: "ブラウザの画面",
        pick: "TypeScriptとReact",
        href: "/react",
        reason: "画面はブラウザで動く言語で作り、PythonはAPIの側に置きます。",
      },
      {
        want: "多くの通信を同時に受け持つサーバー",
        pick: "Go",
        href: "/go",
        reason: "同時に進める処理を短く書け、1つのファイルで置けます。",
      },
      {
        want: "計算そのものを速くする",
        pick: "RustやC++",
        href: "/rust",
        linked: "Rust",
        reason: "遅い部分だけを書き、Pythonから呼び出します。",
      },
      {
        want: "決まった入力から、決まった答えを出す処理",
        pick: "ふつうのプログラム",
        reason: "条件で書けるなら、機械学習より安く、理由も説明できます。",
      },
    ],
    usage: {
      of: "languages",
      items: ["Python", "JavaScript", "TypeScript", "Java", "C++"],
    },
    japan: ["Python", "TypeScript", "JavaScript", "Java", "C++"],
    reading:
      "Pythonを使う人は、2017年の31.7%から2026年の58.0%まで増えました。日本で公開のリポジトリに書いた人も、3年で3.8倍です。AI以外の、自動化やWebの用途も含む数です。",
  },
} satisfies Partial<Record<ManualId, StackGuide>>;

export type StackGuideId = keyof typeof STACK_GUIDES;
