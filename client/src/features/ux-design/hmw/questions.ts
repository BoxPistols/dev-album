export interface Idea {
  text: string;
  /** 何についての案か */
  topic: string;
  /** 元の課題を直す案か */
  helps: boolean;
}

export interface Question {
  text: string;
  ideas: readonly Idea[];
}

export interface Challenge {
  label: string;
  problem: string;
  /** 狭い・ちょうどよい・広い、の順 */
  questions: readonly [Question, Question, Question];
}

export const WIDTHS = ["狭い", "ちょうどよい", "広い"] as const;

export const CHALLENGES: readonly Challenge[] = [
  {
    label: "アプリの初回設定",
    problem: "ユーザーがアプリの初回設定で離脱している",
    questions: [
      {
        text: "初回設定の画面を、5枚から3枚に減らすには？",
        ideas: [
          { text: "2枚を1枚にまとめる", topic: "画面の数", helps: true },
          { text: "任意の項目を外す", topic: "画面の数", helps: true },
        ],
      },
      {
        text: "設定を終える前から、役に立つと感じてもらうには？",
        ideas: [
          { text: "設定なしで1回使えるようにする", topic: "順番", helps: true },
          { text: "おすすめの設定で始める", topic: "初期値", helps: true },
          { text: "残りの手順を見せる", topic: "見通し", helps: true },
          {
            text: "途中でやめても、続きから始まる",
            topic: "再開",
            helps: true,
          },
        ],
      },
      {
        text: "もっと好かれるアプリにするには？",
        ideas: [
          { text: "マスコットを作る", topic: "絵", helps: false },
          { text: "動画の広告を出す", topic: "宣伝", helps: false },
          {
            text: "設定をあとからでもできるようにする",
            topic: "順番",
            helps: true,
          },
          { text: "友達を紹介すると特典が付く", topic: "特典", helps: false },
        ],
      },
    ],
  },
  {
    label: "ECサイトのカート",
    problem: "ECサイトでカート放棄率が高い",
    questions: [
      {
        text: "購入ボタンを、もっと目立つ色にするには？",
        ideas: [
          {
            text: "ボタンを濃い色にする",
            topic: "ボタンの見た目",
            helps: true,
          },
          { text: "ボタンを大きくする", topic: "ボタンの見た目", helps: true },
        ],
      },
      {
        text: "購入の途中で、不安や手間を感じる所を減らすには？",
        ideas: [
          { text: "送料をカートの中で見せる", topic: "料金", helps: true },
          {
            text: "会員登録なしで買えるようにする",
            topic: "登録",
            helps: true,
          },
          { text: "届く日を先に出す", topic: "配送", helps: true },
          { text: "返品の決まりを1文で添える", topic: "返品", helps: true },
        ],
      },
      {
        text: "売上を伸ばすには？",
        ideas: [
          { text: "商品を増やす", topic: "品ぞろえ", helps: false },
          { text: "値下げの日を作る", topic: "価格", helps: false },
          { text: "支払いの方法を増やす", topic: "支払い", helps: true },
          { text: "SNSに広告を出す", topic: "宣伝", helps: false },
        ],
      },
    ],
  },
  {
    label: "社内ツールのマニュアル",
    problem: "社内ツールのマニュアルが読まれない",
    questions: [
      {
        text: "マニュアルを、10ページから5ページに縮めるには？",
        ideas: [
          { text: "図を減らす", topic: "ページの数", helps: true },
          { text: "使わない章を消す", topic: "ページの数", helps: true },
        ],
      },
      {
        text: "マニュアルを開かずに、迷った所を自分で直せるようにするには？",
        ideas: [
          {
            text: "欄のそばに、書き方の例を出す",
            topic: "画面の言葉",
            helps: true,
          },
          { text: "よく使う操作を最初に並べる", topic: "並び順", helps: true },
          {
            text: "間違えたら、1つ前に戻せるようにする",
            topic: "取り消し",
            helps: true,
          },
          {
            text: "エラーの文に、次の一手を書く",
            topic: "エラー",
            helps: true,
          },
        ],
      },
      {
        text: "社員の仕事を、もっと楽にするには？",
        ideas: [
          { text: "会議を減らす", topic: "会議", helps: false },
          { text: "新しい端末を配る", topic: "機材", helps: false },
          {
            text: "よく聞かれる質問を画面に出す",
            topic: "画面の言葉",
            helps: true,
          },
          { text: "休憩の部屋を作る", topic: "場所", helps: false },
        ],
      },
    ],
  },
];

export function summarize({ ideas }: Question) {
  return {
    ideas: ideas.length,
    topics: new Set(ideas.map(({ topic }) => topic)).size,
    helps: ideas.filter(({ helps }) => helps).length,
  };
}
