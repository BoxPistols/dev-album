// 基礎編と応用編の灯台。撮影台に置いた模型を、ページごとに違う面から調べる。
// 素のThree.jsのスクリプトを部品に分けてあり、上から順につなぐと1本のコードとして動く。
// 各ページの本文には、ここから`excerpt`で取り出した行を載せる（本文用に書き写さない）。
import type { DemoPart } from "@/features/threejs/Demo";
import { STAGE, STAGE_WITHOUT_VIEW } from "@/features/threejs/stage";
import { pages } from "@/lib/navigation";
import animationDemo from "./demos/animation.js?raw";
import explodedDemo from "./demos/exploded.js?raw";
import finishesDemo from "./demos/finishes.js?raw";
import formsDemo from "./demos/forms.js?raw";
import familyDemo from "./demos/family.js?raw";
import focusDemo from "./demos/focus.js?raw";
import frameWidthDemo from "./demos/frameWidth.js?raw";
import frustumDemo from "./demos/frustum.js?raw";
import houseDemo from "./demos/house.js?raw";
import daylightDemo from "./demos/daylight.js?raw";
import lampsDemo from "./demos/lamps.js?raw";
import layeringDemo from "./demos/layering.js?raw";
import nightTowerDemo from "./demos/nightTower.js?raw";
import orbitLabDemo from "./demos/orbitLab.js?raw";
import outputDemo from "./demos/output.js?raw";
import pickPartsDemo from "./demos/pickParts.js?raw";
import surfacesDemo from "./demos/surfaces.js?raw";
import textureStepsDemo from "./demos/textureSteps.js?raw";
import uvDemo from "./demos/uv.js?raw";
import kit from "./kit.js?raw";
import layers from "./layers.js?raw";
import maps from "./maps.js?raw";
import model from "./model.js?raw";
import bricks from "./samples/bricks.js?raw";
import buoy from "./samples/buoy.js?raw";
import first from "./samples/first.js?raw";
import fitFrame from "./samples/fitFrame.js?raw";
import glow from "./samples/glow.js?raw";
import lens from "./samples/lens.js?raw";
import lights from "./samples/lights.js?raw";
import lit from "./samples/lit.js?raw";
import loadModel from "./samples/loadModel.js?raw";
import loop from "./samples/loop.js?raw";
import metal from "./samples/metal.js?raw";
import orbit from "./samples/orbit.js?raw";
import pick from "./samples/pick.js?raw";
import setup from "./samples/setup.js?raw";
import shapes from "./samples/shapes.js?raw";
import studio from "./studio.js?raw";

/** 部品のコード。`excerpt`で行を取り出すときに使う */
export const LIGHTHOUSE = { stage: STAGE, studio, layers, maps, kit, model } as const;

/** 部品を使わず、これだけで動く短いコード。`CodePreview`に渡し、書き換えながら結果を見る */
export const SAMPLES = {
  first,
  lit,
  lens,
  shapes,
  metal,
  setup,
  lights,
  loop,
  buoy,
  fitFrame,
  orbit,
  bricks,
  loadModel,
  glow,
  pick,
} as const;

/** `/threejs/`の後ろのパスで表した、基礎編と応用編のページ */
type BasicsPage = `${"basics" | "applied"}/${string}`;

const titleOf = (page: BasicsPage) => pages.find(({ path }) => path === `/threejs/${page}`)?.title;

/** 部品と、それを説明するページ */
const PARTS = {
  stage: { name: "土台（レンダラー・カメラの操作）", code: STAGE, page: "basics/scene" },
  screen: { name: "土台（視点の操作を外したもの）", code: STAGE_WITHOUT_VIEW, page: "basics/scene" },
  studio: { name: "撮影台（照明・影・床）", code: studio, page: "basics/light" },
  layers: { name: "重ね描き", code: layers, page: "basics/renderer" },
  maps: { name: "質感の画像（漆喰・石積み・木）", code: maps, page: "applied/textures" },
  kit: { name: "素材と、形を作る道具", code: kit, page: "basics/geometry" },
  model: { name: "灯台の模型", code: model, page: "basics/geometry" },
} as const satisfies Record<string, { name: string; code: string; page: BasicsPage }>;

type PartName = keyof typeof PARTS;

interface BasicsDemo {
  page: BasicsPage;
  /** 使う部品（読み込む順。後ろの部品は、前の部品で作った値を使う） */
  parts: readonly PartName[];
  /** 最後につなぐ組み立てのコード */
  code: string;
}

/** 灯台を撮影台に置くまでの部品 */
const MODEL = ["stage", "studio", "layers", "maps", "kit", "model"] as const satisfies readonly PartName[];
/** 灯台を使わず、撮影台に別の物を並べるときの部品 */
const TABLE = ["stage", "studio", "layers", "maps", "kit"] as const satisfies readonly PartName[];

const DEMOS = {
  family: { page: "basics/scene", parts: MODEL, code: familyDemo },
  frustum: { page: "basics/camera", parts: MODEL, code: frustumDemo },
  focus: { page: "basics/camera", parts: MODEL, code: focusDemo },
  forms: { page: "basics/geometry", parts: TABLE, code: formsDemo },
  exploded: { page: "basics/geometry", parts: MODEL, code: explodedDemo },
  surfaces: { page: "basics/material", parts: TABLE, code: surfacesDemo },
  finishes: { page: "basics/material", parts: TABLE, code: finishesDemo },
  output: { page: "basics/renderer", parts: MODEL, code: outputDemo },
  layering: { page: "basics/renderer", parts: MODEL, code: layeringDemo },
  lamps: { page: "basics/light", parts: TABLE, code: lampsDemo },
  daylight: { page: "basics/light", parts: MODEL, code: daylightDemo },
  animation: { page: "basics/animation", parts: MODEL, code: animationDemo },
  frameWidth: { page: "applied/responsive", parts: MODEL, code: frameWidthDemo },
  orbitLab: { page: "applied/orbit-controls", parts: ["screen", "studio", "layers", "maps", "kit", "model"], code: orbitLabDemo },
  uv: { page: "applied/textures", parts: MODEL, code: uvDemo },
  textureSteps: { page: "applied/textures", parts: MODEL, code: textureStepsDemo },
  house: { page: "applied/model-loading", parts: ["stage", "studio", "layers"], code: houseDemo },
  nightTower: { page: "applied/post-processing", parts: ["stage", "studio", "maps", "kit", "model"], code: nightTowerDemo },
  pickParts: { page: "applied/interaction", parts: MODEL, code: pickPartsDemo },
} as const satisfies Record<string, BasicsDemo>;

export type BasicsDemoName = keyof typeof DEMOS;

/** デモの組み立てのコード。`excerpt`で行を取り出すときに使う */
export const assembly = (name: BasicsDemoName): string => DEMOS[name].code;

/** デモを、つなぐ順に並べた部品の一覧にする */
export function basicsDemo(name: BasicsDemoName): readonly DemoPart[] {
  const { page, parts, code }: BasicsDemo = DEMOS[name];
  return [
    ...parts.map((key) => {
      const part = PARTS[key];
      return { name: part.name, code: part.code, shownIn: part.page === page ? undefined : titleOf(part.page) };
    }),
    { name: "組み立て", code },
  ];
}

export const BASICS_DEMO_NAMES = Object.keys(DEMOS) as BasicsDemoName[];
