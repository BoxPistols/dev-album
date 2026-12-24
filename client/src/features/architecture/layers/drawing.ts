import { FILES, levelOf, PLACES, violationsOf, type FileId, type Import, type Layout, type PlaceId } from "./model";

/** 段・ファイル・線の、図の中の位置。横は図の幅に対する%、縦はpx */

export interface Box {
  x: number;
  width: number;
  y: number;
  height: number;
}

type Point = readonly [x: number, y: number];

export interface Line extends Import {
  /** svgのpathのd */
  path: string;
  /** 矢印の先の位置と、向き */
  head: { x: number; y: number; to: "up" | "down" | "left" | "right" };
  isWrong: boolean;
}

export interface Drawing {
  height: number;
  places: Record<PlaceId, Box>;
  files: Record<FileId, Box>;
  lines: Line[];
}

export const CHIP_HEIGHT = 36;
const CHIP_STEP = 44;
const HEADER = 28;
/** 機能の名前は2行で書く */
const FEATURE_HEADER = 42;
const GAP = 40;
/** いちばん下の段の下を回る線のための余白 */
const FOOT = 18;
const COLUMN = 100 / 3;
/** ファイルの左の余白と、右に空けておく線の通り道 */
const MARGIN = 1;
const GUTTER = 5.4;
/** 通り道の中の2つの車線。出る線は内側、入る線は外側を通る */
const OUT_LANE = 1.6;
const IN_LANE = 3.8;

/** ファイルの枠のうち、線をつなぐ横の位置（0が左端、1が右端） */
const PORT = { topIn: 0.95, topOut: 0.86, bottomOut: 0.4, bottomIn: 0.7, next: 0.5 };

interface Spot {
  place: PlaceId;
  column: number;
  /** その列の、上から何番目か */
  row: number;
  isFirst: boolean;
  isLast: boolean;
  box: Box;
}

/** ファイルを、段の中の列に並べる。appとsharedは横に3つずつ、機能は縦に1列 */
function spotsOf(layout: Layout, places: Record<PlaceId, Box>): Record<FileId, Spot> {
  const entries = PLACES.flatMap(({ id: place }) => {
    const inside = FILES.filter(({ id }) => layout[id] === place).map(({ id }) => id);
    const isFeature = levelOf(place) === 1;
    const area = places[place];
    return inside.map((file, i): [FileId, Spot] => {
      const column = isFeature ? Math.round(area.x / COLUMN) : i % 3;
      const row = isFeature ? i : Math.floor(i / 3);
      const top = area.y + (isFeature ? FEATURE_HEADER : HEADER) + row * CHIP_STEP;
      return [
        file,
        {
          place,
          column,
          row,
          isFirst: row === 0,
          isLast: (isFeature ? i + 1 : i + 3) >= inside.length,
          box: { x: column * COLUMN + MARGIN, width: COLUMN - MARGIN - GUTTER, y: top, height: CHIP_HEIGHT },
        },
      ];
    });
  });
  return Object.fromEntries(entries) as Record<FileId, Spot>;
}

const right = ({ box }: Spot) => box.x + box.width;
const bottom = ({ box }: Spot) => box.y + box.height;
const middle = ({ box }: Spot) => box.y + box.height / 2;
const port = ({ box }: Spot, at: number) => box.x + box.width * at;

/** 縦と横だけの折れ線。角を少し丸める */
function polyline(points: readonly Point[]): string {
  return points
    .map(([x, y], i) => {
      if (i === 0) return `${x} ${y}`;
      const next = points[i + 1];
      if (!next) return `L ${x} ${y}`;
      const near = ([px, py]: Point): Point => [
        x + Math.sign(px - x) * Math.min(1.2, Math.abs(px - x) / 2),
        y + Math.sign(py - y) * Math.min(6, Math.abs(py - y) / 2),
      ];
      return `L ${near(points[i - 1]).join(" ")} Q ${x} ${y} ${near(next).join(" ")}`;
    })
    .join(" ");
}

/** 段と段のあいだだけを、なめらかに横へ移る */
function curve([x1, y1]: Point, [x2, y2]: Point): string {
  const half = (y1 + y2) / 2;
  return `C ${x1} ${half} ${x2} ${half} ${x2} ${y2}`;
}

type Route = Pick<Line, "path" | "head">;

/** 同じ段の中の線 */
function sameLevel(from: Spot, to: Spot, floor: number): Route {
  if (from.column === to.column && Math.abs(from.row - to.row) === 1) {
    const isDown = to.row > from.row;
    const x = port(from, PORT.next);
    const [y1, y2] = isDown ? [bottom(from), to.box.y] : [from.box.y, bottom(to)];
    return { path: `M ${polyline([[x, y1], [x, y2]])}`, head: { x, y: y2, to: isDown ? "down" : "up" } };
  }
  if (from.column === to.column) {
    const lane = right(from) + OUT_LANE;
    const points: Point[] = [[right(from), middle(from)], [lane, middle(from)], [lane, middle(to)], [right(to), middle(to)]];
    return { path: `M ${polyline(points)}`, head: { x: right(to), y: middle(to), to: "left" } };
  }
  // 隣の列へは、あいだの通り道を使う
  if (Math.abs(from.column - to.column) === 1) {
    const isRight = to.column > from.column;
    const lane = right(isRight ? from : to) + IN_LANE;
    const [x1, x2] = isRight ? [right(from), to.box.x] : [from.box.x, right(to)];
    const points: Point[] =
      from.box.y === to.box.y
        ? [[x1, middle(from)], [x2, middle(to)]]
        : [[x1, middle(from)], [lane, middle(from)], [lane, middle(to)], [x2, middle(to)]];
    return { path: `M ${polyline(points)}`, head: { x: x2, y: middle(to), to: isRight ? "right" : "left" } };
  }
  // 1つ先の列へは、段の下を回る。向きごとに高さを変え、線を重ねない
  const lane = floor + (to.column > from.column ? 8 : 14);
  const out: Point[] = from.isLast
    ? [[port(from, PORT.bottomOut), bottom(from)]]
    : [[right(from), middle(from)], [right(from) + OUT_LANE, middle(from)]];
  const back = from.isLast ? port(from, PORT.bottomOut) : right(from) + OUT_LANE;
  const enter = to.isLast ? port(to, PORT.bottomIn) : right(to) + IN_LANE;
  const end: Point[] = to.isLast ? [[enter, bottom(to)]] : [[enter, middle(to)], [right(to), middle(to)]];
  return {
    path: `M ${polyline([...out, [back, lane], [enter, lane], ...end])}`,
    head: to.isLast ? { x: enter, y: bottom(to), to: "up" } : { x: right(to), y: middle(to), to: "left" },
  };
}

/** 段をまたぐ線。段の中は縦に通り、段と段のあいだで横へ移る */
function acrossLevels(from: Spot, to: Spot, middleArea: Box, places: Record<PlaceId, Box>): Route {
  const isDown = levelOf(from.place) > levelOf(to.place);
  /** 段の、相手に近い側の端 */
  const edge = ({ place }: Spot, towardsBottom: boolean) => places[place].y + (towardsBottom ? places[place].height : 0);

  const canLeave = isDown ? from.isLast : from.isFirst;
  const x1 = canLeave ? port(from, isDown ? PORT.bottomOut : PORT.topOut) : right(from) + OUT_LANE;
  const start: Point = [x1, edge(from, isDown)];
  const out: Point[] = canLeave
    ? [[x1, isDown ? bottom(from) : from.box.y], start]
    : [[right(from), middle(from)], [x1, middle(from)], start];

  const canEnter = isDown ? to.isFirst : to.isLast;
  const x2 = canEnter ? port(to, isDown ? PORT.topIn : PORT.bottomIn) : right(to) + IN_LANE;
  const y2 = isDown ? to.box.y : bottom(to);
  // 機能の段では、名前の上を斜めに横切らないように、段の端から縦に入る
  const gate: Point = [x2, canEnter && to.place === "shared" ? y2 : edge(to, !isDown)];

  // appとsharedのあいだでは、機能の段の通り道をまっすぐ抜ける
  const skips = Math.abs(levelOf(from.place) - levelOf(to.place)) === 2;
  const lane = right(to) + IN_LANE;
  const [enterMiddle, leaveMiddle] = isDown
    ? [middleArea.y, middleArea.y + middleArea.height]
    : [middleArea.y + middleArea.height, middleArea.y];
  const travel = skips
    ? `${curve(start, [lane, enterMiddle])} L ${lane} ${leaveMiddle} ${curve([lane, leaveMiddle], gate)}`
    : curve(start, gate);

  const end: Point[] = canEnter ? [gate, [x2, y2]] : [gate, [x2, middle(to)], [right(to), middle(to)]];
  return {
    path: `M ${polyline(out)} ${travel} ${polyline(end).replace(/^\S+ \S+ /, "")}`,
    head: canEnter ? { x: x2, y: y2, to: isDown ? "down" : "up" } : { x: right(to), y: middle(to), to: "left" },
  };
}

/** 図の全体。いつもの数なら、ファイルを移しても高さは変わらない。違反の線は、上に重なるように後ろへ並べる */
export function drawingOf(layout: Layout, imports: readonly Import[]): Drawing {
  const rowsIn = (place: PlaceId) => {
    const count = FILES.filter(({ id }) => layout[id] === place).length;
    return levelOf(place) === 1 ? count : Math.ceil(count / 3);
  };
  const features: PlaceId[] = ["auth", "products", "cart"];
  const top = HEADER + Math.max(1, rowsIn("app")) * CHIP_STEP;
  const height = FEATURE_HEADER + Math.max(3, ...features.map(rowsIn)) * CHIP_STEP;
  const low = HEADER + Math.max(1, rowsIn("shared")) * CHIP_STEP;
  const feature = (column: number): Box => ({ x: COLUMN * column, width: COLUMN, y: top + GAP, height });
  const places: Record<PlaceId, Box> = {
    app: { x: 0, width: 100, y: 0, height: top },
    auth: feature(0),
    products: feature(1),
    cart: feature(2),
    shared: { x: 0, width: 100, y: top + height + GAP * 2, height: low },
  };
  const spots = spotsOf(layout, places);
  const wrong = new Set(violationsOf(layout, imports).map(({ from, to }) => `${from}-${to}`));
  const lines = imports
    .map(({ from, to }): Line => {
      const [a, b] = [spots[from], spots[to]];
      const route =
        levelOf(a.place) === levelOf(b.place)
          ? sameLevel(a, b, places[a.place].y + places[a.place].height)
          : acrossLevels(a, b, places.auth, places);
      return { from, to, ...route, isWrong: wrong.has(`${from}-${to}`) };
    })
    .sort((a, b) => Number(a.isWrong) - Number(b.isWrong));
  return {
    height: places.shared.y + low + FOOT,
    places,
    files: Object.fromEntries(FILES.map(({ id }) => [id, spots[id].box])) as Record<FileId, Box>,
    lines,
  };
}
