// 開発編の飛行ゲーム。海の編の部品（空・雲・波・海面）の上に、島・機体・飛び方・カメラ・計器を足す。
// 素のThree.jsのスクリプトを部品に分けてあり、上から順につなぐと1本のコードとして動く。
// 各ページの本文には、ここから`excerpt`で取り出した行を載せる（本文用に書き写さない）。
import type { DemoPart } from "@/features/threejs/Demo";
import { seaParts } from "@/features/threejs/sea";
import { pages } from "@/lib/navigation";
import aircraftDemo from "./demos/aircraft.js?raw";
import cameraDemo from "./demos/camera.js?raw";
import gameDemo from "./demos/game.js?raw";
import overviewDemo from "./demos/overview.js?raw";
import physicsDemo from "./demos/physics.js?raw";
import terrainDemo from "./demos/terrain.js?raw";
import cockpit from "./cockpit.js?raw";
import game from "./game.js?raw";
import gamehud from "./gamehud.js?raw";
import hud from "./hud.js?raw";
import land from "./land.js?raw";
import motion from "./motion.js?raw";
import plane from "./plane.js?raw";
import rig from "./rig.js?raw";
import route from "./route.js?raw";
import world from "./world.js?raw";

/** 部品のコード。`excerpt`で行を取り出すときに使う */
export const FLIGHT = {
  land, plane, cockpit, motion, world, route, rig, hud, game, gamehud,
  overviewDemo, aircraftDemo, terrainDemo, physicsDemo, cameraDemo, gameDemo,
} as const;

/** パスの末尾で表した、開発編のページ */
export type FlightPage = "overview" | "aircraft" | "terrain" | "physics" | "camera" | "hud-gameloop";

const titleOf = (page: FlightPage) => pages.find(({ path }) => path === `/threejs/game-dev/${page}`)?.title;

/** 海の編から使う部品の数（土台・空・雲・波・海面・物を作る道具・日差しと影） */
const SEA_COUNT = 7;

/** 部品と、それを説明するページ */
const PARTS = {
  land: { name: "島（地形・植生・波打ち際）", code: land, page: "terrain" },
  plane: { name: "機体", code: plane, page: "aircraft" },
  cockpit: { name: "操縦席と計器盤", code: cockpit, page: "aircraft" },
  motion: { name: "飛び方と操縦の助け", code: motion, page: "physics" },
  world: { name: "世界（天気・影・翼の先の渦）", code: world, page: "overview" },
  route: { name: "自動操縦", code: route, page: "overview" },
  rig: { name: "カメラ", code: rig, page: "camera" },
  hud: { name: "計器", code: hud, page: "hud-gameloop" },
  game: { name: "ゲーム（輪・得点・操縦）", code: game, page: "hud-gameloop" },
  gamehud: { name: "ゲームの表示", code: gamehud, page: "hud-gameloop" },
} as const satisfies Record<string, { name: string; code: string; page: FlightPage }>;

/** ページごとの、使う部品（読み込む順。後ろの部品は、前の部品で作った値を使う）と、最後につなぐ組み立てのコード */
const DEMOS: Record<FlightPage, { parts: readonly (keyof typeof PARTS)[]; code: string }> = {
  overview: { parts: ["land", "plane", "cockpit", "motion", "world", "route", "rig"], code: overviewDemo },
  aircraft: { parts: ["plane", "cockpit"], code: aircraftDemo },
  terrain: { parts: ["land"], code: terrainDemo },
  physics: { parts: ["land", "plane", "cockpit", "motion", "world", "hud"], code: physicsDemo },
  camera: { parts: ["land", "plane", "cockpit", "motion", "world", "route", "rig"], code: cameraDemo },
  "hud-gameloop": { parts: ["land", "plane", "cockpit", "motion", "world", "route", "rig", "hud", "game", "gamehud"], code: gameDemo },
};

/** ページのデモを、つなぐ順に並べた部品の一覧にする */
export function flightDemo(page: FlightPage): readonly DemoPart[] {
  const { parts, code } = DEMOS[page];
  return [
    ...seaParts(SEA_COUNT),
    ...parts.map((key) => {
      const part = PARTS[key];
      return { name: part.name, code: part.code, shownIn: part.page === page ? undefined : titleOf(part.page) };
    }),
    { name: "組み立て", code },
  ];
}
