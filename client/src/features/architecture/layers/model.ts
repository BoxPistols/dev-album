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

/** app=2、機能=1、shared=0。大きい方から小さい方だけを読み込める */
export const levelOf = (place: PlaceId) => (place === "app" ? 2 : place === "shared" ? 0 : 1);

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
    text: "`CartSummary`を`shared`へ移す。`shared`から機能への線が、違反になる",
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
