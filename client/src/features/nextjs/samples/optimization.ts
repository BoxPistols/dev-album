import type { LabState, NextSample } from "../core/types";
import { ROOT_LAYOUT, swap } from "./bookshop";
import { failed, said } from "./judge";

const COVERS_PAGE = `import Image from "next/image";
import "./covers.css";

const books = [
  { src: "/covers/zoo.jpg", title: "夜の動物園" },
  { src: "/covers/fire.jpg", title: "はじめての焚き火" },
];

export default function Home() {
  return (
    <main>
      <h1>新しく入った本</h1>
      <div className="covers">
        {books.map((book) => (
          <div key={book.src} className="cover">
            <img src={book.src} alt={book.title} />
          </div>
        ))}
      </div>
    </main>
  );
}
`;
const FILLED = swap(COVERS_PAGE, ["<img src={book.src} alt={book.title} />", "<Image src={book.src} alt={book.title} fill />"]);
const SIZED = swap(FILLED, ["fill />", 'fill sizes="50vw" />']);

const images = (state: LabState) => state.html.match(/<img\b[^>]*>/g) ?? [];
const optimized = (tag: string) => /srcset="\/_next\/image/i.test(tag);
/** sizesに書いた、画面の幅に対する割合 */
const share = (tag: string) => Number(/sizes="(?:[^"]*\s)?(\d+)vw"/.exec(tag)?.[1] ?? 100);

/** 並べ方に合わせてsizesを書くと、小さい画像が選ばれる */
export const IMAGE_SIZES: NextSample = {
  id: "image-sizes",
  title: "表示する幅に合わせて、小さい画像を届ける",
  lead: "表紙の画像は、幅2400ピクセル・1800KBです。スマートフォンの半分の幅に、そのまま届いています。`<Image>`に替えて、絵の中に出る幅と大きさがどう変わるかを見ます。",
  files: {
    "app/layout.tsx": ROOT_LAYOUT,
    "app/page.tsx": COVERS_PAGE,
    "app/covers.css": `.covers {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

/* fillの画像は、この枠いっぱいに広がる */
.cover {
  position: relative;
  aspect-ratio: 3 / 2;
}

.cover img {
  display: block;
  width: 100%;
}
`,
  },
  assets: {
    "/covers/zoo.jpg": { width: 2400, height: 1600, kb: 1800, label: "夜の動物園", color: "#1e3a5f" },
    "/covers/fire.jpg": { width: 2400, height: 1600, kb: 1800, label: "焚き火", color: "#7c2d12" },
  },
  missions: [
    {
      id: "replace",
      text: "`<img`を`<Image`に替えて、出てくる文を読む",
      note: "場所を先に空けておくために、`width`と`height`が要ります。書かないと、画像が届いたときに下の文が動きます。",
      done: (state) => failed(state, "image-size"),
      steps: [{ edit: { "app/page.tsx": swap(COVERS_PAGE, ["<img ", "<Image "]) } }],
    },
    {
      id: "fill",
      text: "`fill`を足して、枠いっぱいに出す。絵の中の幅とKBを、はじめと比べる",
      note: "幅を変えた画像が届きました。ただし、画面の幅いっぱいに出す画像として選ばれています。",
      done: (state) => images(state).length > 0 && images(state).every((tag) => optimized(tag) && /data-nimg="fill"/.test(tag)),
      steps: [{ edit: { "app/page.tsx": FILLED } }],
    },
    {
      id: "sizes",
      text: "`sizes=\"50vw\"`を足して、もっと小さい画像が選ばれることを見る",
      note: "「画面の幅の半分で出す」と伝えたので、ブラウザが小さい候補を選べました。",
      done: (state) => images(state).length > 0 && images(state).every((tag) => optimized(tag) && share(tag) <= 50),
      steps: [{ edit: { "app/page.tsx": SIZED } }],
    },
  ],
  answer: { "app/page.tsx": SIZED },
  note: "絵の中のKBは、面積から計算した目安です。選ばれる幅は、画面の幅と、端末の画素の細かさで変わります。",
};

const EMPTY_CONFIG = `import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [],
  },
};

export default nextConfig;
`;
const ALLOWED = swap(EMPTY_CONFIG, ["[]", '[\n      { protocol: "https", hostname: "img.example.com" },\n    ]']);
const NARROWED = swap(ALLOWED, ['hostname: "img.example.com"', 'hostname: "img.example.com", pathname: "/covers/**"']);
const REMOTE_PAGE = `import Image from "next/image";

export default function Home() {
  return (
    <main>
      <h1>海辺の時刻表</h1>
      <Image
        src="https://img.example.com/covers/sea.jpg"
        alt="海辺の駅を描いた表紙"
        width={300}
        height={200}
      />
    </main>
  );
}
`;
const UPLOADED = swap(REMOTE_PAGE, ["/covers/sea.jpg", "/uploads/cat.jpg"]);

/** 外のサイトの画像を許可する */
export const IMAGE_HOST: NextSample = {
  id: "image-host",
  title: "外のサイトの画像を、置き場所を決めて許可する",
  lead: "表紙の画像は、別のサーバーにあります。許可していないので、いまは止まっています。`next.config.ts`に、使ってよい置き場所を書きます。",
  files: { "app/layout.tsx": ROOT_LAYOUT, "app/page.tsx": REMOTE_PAGE, "next.config.ts": EMPTY_CONFIG },
  open: "next.config.ts",
  assets: {
    "https://img.example.com/covers/sea.jpg": { width: 1200, height: 800, kb: 480, label: "海辺の時刻表", color: "#0f5257" },
    "https://img.example.com/uploads/cat.jpg": { width: 1200, height: 800, kb: 520, label: "投稿された写真", color: "#5b2333" },
  },
  missions: [
    {
      id: "allow",
      text: "`remotePatterns`の`[]`の中に`{ protocol: \"https\", hostname: \"img.example.com\" }`を書いて、表紙を出す",
      note: "あなたのサーバーが、外の画像を取りに行って小さくします。だれの画像でも引き受けないように、置き場所を決めておきます。",
      done: (state) => images(state).some((tag) => tag.includes("covers%2Fsea.jpg")),
      steps: [{ edit: { "app/page.tsx": REMOTE_PAGE } }],
    },
    {
      id: "narrow",
      text: "`pathname: \"/covers/**\"`も足す。`app/page.tsx`の`src`を`/uploads/cat.jpg`のほうに変え、止まることを見る",
      note: "同じサーバーの中でも、`/covers/`の下だけに絞れました。必要な範囲だけを書きます。",
      done: (state) =>
        failed(state, "image-host") && /pathname/.test(state.files["next.config.ts"] ?? "") && /uploads/.test(state.files["app/page.tsx"] ?? ""),
      steps: [{ edit: { "app/page.tsx": UPLOADED } }],
    },
  ],
  answer: { "next.config.ts": NARROWED },
};

const META_LAYOUT = `import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  metadataBase: new URL("https://example.com"),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>
        <nav>
          <Link href="/">トップ</Link>
          <Link href="/books/zoo">夜の動物園</Link>
          <Link href="/books/fire">焚き火</Link>
        </nav>
        {children}
      </body>
    </html>
  );
}
`;
const TEMPLATED = swap(META_LAYOUT, [
  "https://example.com\"),\n",
  'https://example.com"),\n  title: { default: "まちの本屋", template: "%s | まちの本屋" },\n',
]);
const META_HOME = `import type { Metadata } from "next";

export const metadata: Metadata = {
  // ここに、titleとdescriptionを書く
};

export default function Home() {
  return (
    <main>
      <h1>まちの本屋</h1>
      <p>駅から歩いて3分の、小さな本屋です。</p>
    </main>
  );
}
`;
const META_FILLED = swap(META_HOME, [
  "  // ここに、titleとdescriptionを書く\n",
  '  title: "まちの本屋",\n  description: "駅から歩いて3分。絵本と旅の本をそろえています。",\n  openGraph: { images: "/ogp/shop.png" },\n',
]);
const META_BOOK = `import type { Metadata } from "next";

const books = {
  zoo: { title: "夜の動物園", text: "閉園後の動物たちを追った写真集です。" },
  fire: { title: "はじめての焚き火", text: "火のおこし方から片付けまで。" },
};

type Props = { params: Promise<{ slug: "zoo" | "fire" }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const book = books[(await params).slug];
  return { title: "本の紹介", description: book.text };
}

export default async function BookPage({ params }: Props) {
  const book = books[(await params).slug];
  return (
    <main>
      <h1>{book.title}</h1>
      <p>{book.text}</p>
    </main>
  );
}
`;
const BOOK_FILE = "app/books/[slug]/page.tsx";

/** 最後に開いた2つの本のページが、別の本か。題を直す前に2冊とも開いていても、直したあとで別の本を開くまでは満たさない */
const comparedBooks = ({ visits }: LabState) =>
  new Set(visits.filter(({ url, status }) => url.startsWith("/books/") && status < 400).slice(-2).map(({ url }) => url)).size === 2;

/** メタデータを書き、検索結果とSNSのカードの見本を変える */
export const META_CARD: NextSample = {
  id: "meta-card",
  title: "メタデータを書いて、検索結果とカードを変える",
  lead: "下の「検索とSNS」は、ページの`metadata`から作った見本です。いまのトップページには、題も説明もありません。",
  files: { "app/layout.tsx": META_LAYOUT, "app/page.tsx": META_HOME, [BOOK_FILE]: META_BOOK },
  panel: "share",
  assets: { "/ogp/shop.png": { width: 1200, height: 630, kb: 96, label: "まちの本屋", color: "#3f3d56" } },
  missions: [
    {
      id: "basic",
      text: "`app/page.tsx`の`metadata`に、`title: \"…\"`と`description: \"…\"`を書く",
      note: "検索結果の題と説明が変わりました。画面の`<h1>`とは、別に決められます。",
      done: (state) => state.url === "/" && state.title !== "" && /name="description" content="[^"]+"/.test(state.html),
      steps: [{ go: "/" }],
    },
    {
      id: "image",
      text: "`openGraph: { images: \"/ogp/shop.png\" }`を足して、SNSのカードに画像を出す",
      note: "カードの題と説明は、`title`と`description`から補われました。",
      done: (state) => /property="og:image" content="[^"]*\/ogp\/shop\.png"/.test(state.html),
      steps: [{ go: "/" }],
    },
    {
      id: "dynamic",
      text: `\`${BOOK_FILE}\`の\`generateMetadata\`で、\`title\`を\`book.title\`に変え、2冊のページを開き比べる`,
      note: "1つのファイルから、URLごとに違う題が作られました。",
      done: (state) => state.url.startsWith("/books/") && comparedBooks(state) && /夜の動物園|はじめての焚き火/.test(state.title),
      steps: [{ click: "焚き火" }, { click: "夜の動物園" }],
    },
    {
      id: "template",
      text: "`app/layout.tsx`の`metadata`に`title: { default: \"まちの本屋\", template: \"%s | まちの本屋\" }`を足して、本のページを開く",
      note: "`%s`に、それぞれのページの題が入ります。店の名前を、ページごとに書かずに済みます。",
      done: (state) => state.url.startsWith("/books/") && said(state, "トップ") && /^.+ \| .+$/.test(state.title),
      steps: [{ go: "/books/zoo" }],
    },
  ],
  answer: {
    "app/layout.tsx": TEMPLATED,
    "app/page.tsx": META_FILLED,
    [BOOK_FILE]: swap(META_BOOK, ['title: "本の紹介"', "title: book.title"]),
  },
};
