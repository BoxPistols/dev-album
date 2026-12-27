import { RANGES, hookAt, type Pose } from "./pose";

/** 荷物の底の中心 */
export interface Spot {
  x: number;
  y: number;
  z: number;
}

/** 軸に沿った箱。ぶつかる物は、すべてこの形で表す */
interface Block {
  name: string;
  x: readonly [number, number];
  y: readonly [number, number];
  z: readonly [number, number];
}

export interface Harbor {
  pose: Pose;
  /** 荷物の位置。つかんでいる荷物は、フックと一緒に動く */
  cargos: readonly Spot[];
  held: number | null;
  /** いちばん新しい出来事。操作の下に出す */
  message: string;
}

/** 荷物の大きさ */
export const CARGO = { width: 2.4, height: 1.8 } as const;
/** フックの原点から、いちばん下まで */
const HOOK = 1.1;
/** 船倉。ここに入れた荷物を、積んだと数える */
export const HOLD = { x: [10.2, 16.8], z: [-8, 8], floor: -0.4 } as const;
/** 船の甲板の高さと、船の幅。細くなる船首は、フックも荷物も届かない所（zが-18より先）から始める */
export const DECK = 2;
export const HULL = { x: [9, 18], z: [-18, 14] } as const;
export const BRIDGE = { x: [10.5, 16.5], y: [DECK, 6.4], z: [10.2, 13.4] } as const;
export const QUAY_EDGE = 8;
export const WATER = -1.6;

const BLOCKS: readonly Block[] = [
  { name: "岸壁", x: [-90, QUAY_EDGE], y: [-9, 0], z: [-90, 90] },
  { name: "水面", x: [QUAY_EDGE, 90], y: [-9, WATER], z: [-90, 90] },
  { name: "船倉の底", x: HULL.x, y: [-9, HOLD.floor], z: HULL.z },
  { name: "船の縁", x: [HULL.x[0], HOLD.x[0]], y: [-9, DECK], z: HULL.z },
  { name: "船の縁", x: [HOLD.x[1], HULL.x[1]], y: [-9, DECK], z: HULL.z },
  { name: "甲板", x: HULL.x, y: [-9, DECK], z: [HULL.z[0], HOLD.z[0]] },
  { name: "甲板", x: HULL.x, y: [-9, DECK], z: [HOLD.z[1], HULL.z[1]] },
  { name: "船の操舵室", ...BRIDGE },
];

export const START: Harbor = {
  pose: { turn: 0, lift: 30, length: 6 },
  cargos: [{ x: -5, y: 0, z: 12.5 }, { x: 1.5, y: 0, z: 14 }, { x: -10, y: 0, z: 9 }],
  held: null,
  message: "フックを荷物の真上へ動かし、触れるまで下ろしてください。",
};

/** 船倉の中の、置く場所の目安 */
export const SLOTS: readonly Spot[] = [-5, 0, 5].map((z) => ({ x: 13.5, y: HOLD.floor, z }));

const around = (center: number, width: number) => [center - width / 2, center + width / 2] as const;
const boxOf = ({ x, y, z }: Spot, name = "荷物"): Block => ({ name, x: around(x, CARGO.width), y: [y, y + CARGO.height], z: around(z, CARGO.width) });

const EDGE = 1e-6;   // 接しているだけなら、ぶつかったとみなさない
const overlaps = (a: Block, b: Block, axes: readonly ("x" | "y" | "z")[] = ["x", "y", "z"]) =>
  axes.every((axis) => a[axis][0] < b[axis][1] - EDGE && b[axis][0] < a[axis][1] - EDGE);

/** その姿勢での、荷物の位置。つかんだときのフックとのずれを保つ */
function carry({ pose, cargos, held }: Harbor, next: Pose): readonly Spot[] {
  if (held === null) return cargos;
  const from = hookAt(pose), to = hookAt(next);
  return cargos.map((spot, at) => at === held ? { x: spot.x + to.x - from.x, y: spot.y + to.y - from.y, z: spot.z + to.z - from.z } : spot);
}

const BOOM = "クレーンの腕";
const BOOM_HALF = 0.65;   // 腕の中心から、下の面まで

/** つり上げた荷物が、斜めの腕に当たるか。腕は先から根元へ下がるので、荷物の上の高さで、内側の角と比べる */
function touchesBoom(pose: Pose, spot: Spot) {
  if (pose.lift === 0) return false;
  const { x, z, reach, top } = hookAt(pose), slope = (pose.lift * Math.PI) / 180;
  const inward = Math.max(...around(spot.x, CARGO.width).flatMap((cx) => around(spot.z, CARGO.width).map((cz) => reach - (cx * x + cz * z) / reach)));
  return inward > (top - spot.y - CARGO.height) / Math.tan(slope) - BOOM_HALF / Math.sin(slope);
}

/** ロープ・フック・荷物のどれかがぶつかる物。無ければundefined */
function hit(pose: Pose, cargos: readonly Spot[], held: number | null) {
  const { x, y, z, top } = hookAt(pose);
  const moving: Block[] = [{ name: "フック", x: around(x, 0.5), y: [y - HOOK, top], z: around(z, 0.5) }];
  if (held !== null) {
    if (touchesBoom(pose, cargos[held]!)) return BOOM;
    moving.push(boxOf(cargos[held]!));
  }
  const still = [...BLOCKS, ...cargos.filter((_, at) => at !== held).map((spot) => boxOf(spot))];
  return still.find((block) => moving.some((box) => overlaps(box, block)))?.name;
}

/** 当たったときに、先にすること。ロープを動かしていて当たったときは、止まるだけでよい */
function advice(name: string, { lift, length }: Pose, change: Partial<Pose>) {
  if (change.length !== undefined) return "";
  if (name === BOOM) return "先にロープを伸ばしてください。";
  if (length > RANGES.length[0]) return "先に巻き上げてください。";
  return change.turn !== undefined && lift < RANGES.lift[1] ? "先に腕を上げてください。" : "";
}

/** 目標の姿勢まで少しずつ動かし、何かに当たる手前で止める */
export function move(harbor: Harbor, change: Partial<Pose>): Harbor {
  const from = harbor.pose, to = { ...from, ...change };
  const steps = Math.ceil(Math.max(Math.abs(to.turn - from.turn) / 0.5, Math.abs(to.lift - from.lift) / 0.5, Math.abs(to.length - from.length) / 0.05));
  let last = harbor;
  for (let step = 1; step <= steps; step++) {
    const at = (key: keyof Pose) => step === steps ? to[key] : from[key] + ((to[key] - from[key]) * step) / steps;
    const pose = { turn: at("turn"), lift: at("lift"), length: at("length") };
    const cargos = carry(last, pose);
    const name = hit(pose, cargos, harbor.held);
    if (name) return { ...last, message: `${name}に当たる手前で止めました。${advice(name, last.pose, change)}` };
    last = { ...harbor, pose, cargos, message: "" };
  }
  return last;
}

/** つかめる荷物の番号。真上0.8m以内で、フックの下から荷物まで1m以内 */
function graspable({ pose, cargos }: Harbor) {
  const hook = hookAt(pose);
  return cargos.findIndex(({ x, y, z }) => {
    const gap = hook.y - HOOK - (y + CARGO.height);
    return Math.hypot(hook.x - x, hook.z - z) <= 0.8 && gap >= -EDGE && gap <= 1;
  });
}

export function grab(harbor: Harbor): Harbor {
  const at = graspable(harbor);
  return at < 0
    ? { ...harbor, message: "フックの下に、つかめる荷物がありません。荷物の真上0.8m以内で、触れるまで下ろしてください。" }
    : { ...harbor, held: at, message: `荷物${at + 1}をつかみました。巻き上げてから、船倉の上へ回してください。` };
}

export const inHold = ({ x, y, z }: Spot) =>
  y < DECK && x > HOLD.x[0] && x < HOLD.x[1] && z > HOLD.z[0] && z < HOLD.z[1];

/** 積み終えた数。つかんでいる荷物は、船倉の中にあっても数えない */
export const loadedIn = ({ cargos, held }: Harbor) => cargos.filter((spot, at) => at !== held && inHold(spot)).length;

/** 荷物の真下にある物のうち、いちばん高い面。coverは、底の四隅がすべてその面に載るか */
function under(spot: Spot, others: readonly Spot[]) {
  const box = boxOf(spot);
  const below = [...BLOCKS, ...others.map((other) => boxOf(other))].filter((block) => overlaps(box, block, ["x", "z"]) && block.y[1] <= spot.y + EDGE);
  const top = Math.max(...below.map((block) => block.y[1]));
  const level = below.filter((block) => block.y[1] === top);
  const cover = box.x.every((x) => box.z.every((z) => level.some((block) =>
    x >= block.x[0] - EDGE && x <= block.x[1] + EDGE && z >= block.z[0] - EDGE && z <= block.z[1] + EDGE)));
  return { top, cover, name: level[0]!.name };
}

export function release(harbor: Harbor): Harbor {
  const { cargos, held } = harbor;
  if (held === null) return harbor;
  const spot = cargos[held]!, { top, cover, name } = under(spot, cargos.filter((_, at) => at !== held));
  const say = (message: string): Harbor => ({ ...harbor, message });
  if (name === "水面") return say("真下は水面です。船倉か岸壁の上まで動かしてください。");
  if (spot.y - top > 0.4) return say(`まだ${(spot.y - top).toFixed(1)}m浮いています。底が着くまで下ろしてください。`);
  if (!cover) return say(`${name}の端にかかっていて、置くと傾きます。場所をずらしてください。`);
  const placed = cargos.map((cargo, at) => at === held ? { ...cargo, y: top } : cargo);
  const next = { ...harbor, cargos: placed, held: null }, done = loadedIn(next);
  return {
    ...next,
    message: done === placed.length ? "3つとも船倉に積めました。" : inHold(placed[held]!)
      ? `荷物${held + 1}を船倉に置きました。残りは${placed.length - done}つです。`
      : `荷物${held + 1}を${name}に置きました。船倉に入れると、積んだ数に入ります。`,
  };
}

/** 次に向かう場所。荷物を持っていれば空いた置き場所、いなければ積んでいない荷物のうち、旋回がいちばん少ない物 */
export function nextTarget({ pose, cargos, held }: Harbor) {
  const free = held === null
    ? cargos.filter((spot) => !inHold(spot))
    : SLOTS.filter((slot) => !cargos.some((spot, at) => at !== held && inHold(spot) && Math.abs(spot.z - slot.z) < CARGO.width));
  const goals = free.map((spot) => ({
    spot, turn: (Math.atan2(spot.x, spot.z) * 180) / Math.PI, reach: Math.hypot(spot.x, spot.z),
    // フックの原点を下ろす高さ。持っているときは、つかんだときのずれを引き継ぐ
    height: spot.y + (held === null ? CARGO.height + HOOK : hookAt(pose).y - cargos[held]!.y),
  }));
  return goals.sort((a, b) => Math.abs(a.turn - pose.turn) - Math.abs(b.turn - pose.turn))[0];
}

/** フックか荷物の真下にある面の高さ。落ちる場所の目印に使う */
export function landing({ pose, cargos, held }: Harbor) {
  const { x, y, z } = hookAt(pose);
  if (held !== null) return under(cargos[held]!, cargos.filter((_, at) => at !== held)).top;
  const tops = [...BLOCKS, ...cargos.map((spot) => boxOf(spot))]
    .filter((block) => x >= block.x[0] && x <= block.x[1] && z >= block.z[0] && z <= block.z[1] && block.y[1] <= y)
    .map((block) => block.y[1]);
  return Math.max(...tops);
}
