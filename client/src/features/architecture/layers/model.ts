/** ファイルの置き場所と、importの向きの決まり。app→features→sharedの順に、上の段が下の段を読み込む */

export type PlaceId = "app" | "auth" | "products" | "cart" | "shared";
export type FileId = "router" | "LoginForm" | "ProductCard" | "CartSummary" | "useCart" | "Button" | "formatPrice";
export type CartButton = "none" | "direct" | "via-app";

export const PLACES: readonly { id: PlaceId; label: string }[] = [
  { id: "app", label: "app" },
  { id: "auth", label: "features/auth" },
  { id: "products", label: "features/products" },
  { id: "cart", label: "features/cart" },
  { id: "shared", label: "shared" },
];

export const FILES: readonly { id: FileId; text: string }[] = [
  { id: "router", text: "URLごとに、どの画面を出すかを決める" },
  { id: "LoginForm", text: "メールアドレスとパスワードを書く欄" },
  { id: "ProductCard", text: "商品1つを見せるカード" },
  { id: "CartSummary", text: "カートの合計を見せる欄" },
  { id: "useCart", text: "カートの中身を持つフック" },
  { id: "Button", text: "見た目をそろえたボタン。商品のことは何も知らない" },
  { id: "formatPrice", text: "数を「1,200円」の形にする関数" },
];

export type Layout = Readonly<Record<FileId, PlaceId>>;

/** はじめは、2つのファイルの置き場所が合っていない */
export const FIRST_LAYOUT: Layout = {
  router: "app",
  LoginForm: "auth",
  ProductCard: "products",
  CartSummary: "cart",
  useCart: "cart",
  Button: "app",
  formatPrice: "products",
};

export interface Import {
  from: FileId;
  to: FileId;
}

const BASE_IMPORTS: readonly Import[] = [
  { from: "router", to: "LoginForm" },
  { from: "router", to: "ProductCard" },
  { from: "router", to: "CartSummary" },
  { from: "LoginForm", to: "Button" },
  { from: "ProductCard", to: "Button" },
  { from: "ProductCard", to: "formatPrice" },
  { from: "CartSummary", to: "Button" },
  { from: "CartSummary", to: "formatPrice" },
  { from: "CartSummary", to: "useCart" },
];

const EXTRA: Record<CartButton, readonly Import[]> = {
  none: [],
  direct: [{ from: "ProductCard", to: "useCart" }],
  "via-app": [{ from: "router", to: "useCart" }],
};

/** 「カートに入れる」の作り方によって、importが1本変わる */
export const importsOf = (cartButton: CartButton): Import[] => [...BASE_IMPORTS, ...EXTRA[cartButton]];

const levelOf = (place: PlaceId) => (place === "app" ? 2 : place === "shared" ? 0 : 1);

/** その向きに読み込んではいけない理由。よければnull */
export function reasonAgainst(from: PlaceId, to: PlaceId): string | null {
  if (from === to || levelOf(from) > levelOf(to)) return null;
  if (levelOf(from) === levelOf(to)) return "機能どうしは、直接読み込まない";
  return from === "shared" ? "sharedは、どの機能にも頼らない" : "機能は、appを読み込まない";
}

export interface Violation extends Import {
  reason: string;
}

export function violationsOf(layout: Layout, imports: readonly Import[]): Violation[] {
  return imports.flatMap((item) => {
    const reason = reasonAgainst(layout[item.from], layout[item.to]);
    return reason ? [{ ...item, reason }] : [];
  });
}

/** 違反ではないが、置き場所を見直せるファイル。sharedにあるのに、使っている機能が1つだけの物 */
export function loneShared(layout: Layout, imports: readonly Import[]): { file: FileId; user: PlaceId }[] {
  return FILES.flatMap(({ id }) => {
    if (layout[id] !== "shared") return [];
    const users = new Set(imports.filter(({ to }) => to === id).map(({ from }) => layout[from]));
    const [user] = users;
    return users.size === 1 && levelOf(user) === 1 ? [{ file: id, user }] : [];
  });
}

export const labelOf = (place: PlaceId): string => PLACES.find(({ id }) => id === place)?.label ?? place;

export type MissionId = "button" | "clear" | "shared" | "cart";

export const MISSIONS: readonly { id: MissionId; text: string; note?: string }[] = [
  { id: "button", text: "`Button`を`shared`へ移す。`app`へ向かっていた線が、違反ではなくなる" },
  {
    id: "clear",
    text: "残りの違反を見て、1つのファイルを移し、違反を0本にする",
    note: "2つ以上の機能が使う物はsharedへ、1つの機能だけの物はその機能へ置きます。",
  },
  {
    id: "shared",
    text: "`CartSummary`を`shared`へ移してみる。`shared`から機能への線が、違反になる",
    note: "名前が一般的でも、カートを知っている部品は共通の部品にはなりません。",
  },
  {
    id: "cart",
    text: "「カートに入れる」を「商品がカートを読み込む」で作り、違反を見てから「appでつなぐ」に変える",
    note: "appがuseCartを読み込み、ProductCardには「押されたときにすること」をpropsで渡します。商品とカートは、互いを知らずに済みます。",
  },
];

/** いま満たしているミッション。cartだけは、前に違反を見たかどうかも使う */
export function metMissions(layout: Layout, cartButton: CartButton, sawDirect: boolean): MissionId[] {
  const violations = violationsOf(layout, importsOf(cartButton));
  const met: MissionId[] = [];
  if (layout.Button === "shared") met.push("button");
  if (violations.length === 0) met.push("clear");
  if (violations.some(({ from }) => from === "CartSummary" && layout.CartSummary === "shared")) met.push("shared");
  if (sawDirect && cartButton === "via-app" && !violations.some(({ to }) => to === "useCart")) met.push("cart");
  return met;
}

export interface Box {
  /** 横の位置と幅（%） */
  x: number;
  width: number;
  /** 縦の位置と高さ（px） */
  y: number;
  height: number;
}

export const CHIP_HEIGHT = 36;
const CHIP_STEP = 44;
const HEADER = 28;
const GAP = 28;
const COLUMN = 100 / 3;

/** 1つの段の中に並べる位置。appとsharedは横に3つずつ、機能は縦に並べる */
function rowsIn(place: PlaceId, count: number): number {
  return levelOf(place) === 1 ? count : Math.ceil(count / 3);
}

/** 段とファイルの、図の中の位置。いつもの数なら、移しても図の高さは変わらない */
export function drawingOf(layout: Layout): { height: number; places: Record<PlaceId, Box>; files: Record<FileId, Box> } {
  const inside = (place: PlaceId) => FILES.filter(({ id }) => layout[id] === place).map(({ id }) => id);
  const heightOf = (place: PlaceId, minimum: number) => HEADER + Math.max(minimum, rowsIn(place, inside(place).length)) * CHIP_STEP;
  const features: PlaceId[] = ["auth", "products", "cart"];
  const top = heightOf("app", 1);
  const middle = Math.max(...features.map((place) => heightOf(place, 3)));
  const bottom = heightOf("shared", 1);
  const places: Record<PlaceId, Box> = {
    app: { x: 0, width: 100, y: 0, height: top },
    auth: { x: 0, width: COLUMN, y: top + GAP, height: middle },
    products: { x: COLUMN, width: COLUMN, y: top + GAP, height: middle },
    cart: { x: COLUMN * 2, width: COLUMN, y: top + GAP, height: middle },
    shared: { x: 0, width: 100, y: top + middle + GAP * 2, height: bottom },
  };
  const files = Object.fromEntries(
    PLACES.flatMap(({ id: place }) =>
      inside(place).map((file, i): [FileId, Box] => {
        const isColumn = levelOf(place) === 1;
        return [
          file,
          {
            x: places[place].x + (isColumn ? 0 : (i % 3) * COLUMN),
            width: COLUMN,
            y: places[place].y + HEADER + (isColumn ? i : Math.floor(i / 3)) * CHIP_STEP,
            height: CHIP_HEIGHT,
          },
        ];
      }),
    ),
  ) as Record<FileId, Box>;
  return { height: top + middle + bottom + GAP * 2, places, files };
}
