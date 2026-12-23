// データ可視化編の港。架空の水深データから作る模型と、同じ海に潜った景色。
// 素のThree.jsのスクリプトを部品に分けてあり、上から順につなぐと1本のコードとして動く。
// 各ページの本文には、ここから`excerpt`で取り出した行を載せる（本文用に書き写さない）。
import type { DemoPart } from "@/features/threejs/Demo";
import { seaParts } from "@/features/threejs/sea";
import { STAGE } from "@/features/threejs/stage";
import { pages } from "@/lib/navigation";
import deep from "../sea/deep.js?raw";
import reef from "../sea/reef.js?raw";
import colors from "./colors.js?raw";
import data from "./data.js?raw";
import contourDemo from "./demos/contour.js?raw";
import deepScene from "./demos/deep.js?raw";
import glslDemo from "./demos/glsl.js?raw";
import gridDemo from "./demos/grid.js?raw";
import lightDemo from "./demos/light.js?raw";
import modelWaterDemo from "./demos/model-water.js?raw";
import overviewDemo from "./demos/overview.js?raw";
import pickingDemo from "./demos/picking.js?raw";
import schoolScene from "./demos/school.js?raw";
import shadowDemo from "./demos/shadow.js?raw";
import smallGridDemo from "./demos/small-grid.js?raw";
import snowDemo from "./demos/snow.js?raw";
import wavesDemo from "./demos/waves.js?raw";
import workflowDemo from "./demos/workflow.js?raw";
import land from "./land.js?raw";
import studio from "./studio.js?raw";
import terrain from "./terrain.js?raw";
import water from "./water.js?raw";

/** 部品のコード。`excerpt`で行を取り出すときに使う */
export const HARBOR = {
  stage: STAGE, studio, data, terrain, colors, land, water, deep, reef,
  overviewDemo, smallGridDemo, gridDemo, contourDemo, lightDemo, shadowDemo, glslDemo, wavesDemo,
  modelWaterDemo, deepScene, schoolScene, snowDemo, pickingDemo, workflowDemo,
} as const;

/** パスの末尾で表した、データ可視化編のページ */
export type DatavizPage =
  | "overview" | "grid-terrain" | "color-mapping" | "shading" | "glsl-basics" | "underwater" | "particles" | "picking" | "workflow";

const titleOf = (page: DatavizPage) => pages.find(({ path }) => path === `/threejs/dataviz/${page}`)?.title;

/** 部品と、それを説明するページ */
const PARTS = {
  stage: { name: "土台（レンダラー・カメラの操作）", code: STAGE, page: "overview" },
  studio: { name: "撮影台（光・影・床）", code: studio, page: "shading" },
  data: { name: "水深のデータ", code: data, page: "grid-terrain" },
  terrain: { name: "地形と切り口", code: terrain, page: "grid-terrain" },
  colors: { name: "水深の色", code: colors, page: "color-mapping" },
  land: { name: "岸の町と船", code: land, page: "overview" },
  water: { name: "模型の水", code: water, page: "underwater" },
  deep: { name: "水中の光", code: deep, page: "underwater" },
  reef: { name: "海底の景色（砂・岩・海草・魚）", code: reef, page: "particles" },
} as const satisfies Record<string, { name: string; code: string; page: DatavizPage }>;

type PartName = keyof typeof PARTS;

interface HarborDemo {
  page: DatavizPage;
  /** 海の編から使う部品の数。0なら、模型の土台（`stage`）から始める */
  sea: number;
  /** 使う部品（読み込む順。後ろの部品は、前の部品で作った値を使う） */
  parts: readonly PartName[];
  /** 最後につなぐ組み立てのコード */
  code: string;
}

const MODEL = ["stage", "studio", "data", "terrain", "colors", "land", "water"] as const satisfies readonly PartName[];
/** 海の編から使う部品の数（土台・空・雲・波・海面） */
const SEA_COUNT = 5;

const DEMOS = {
  overview: { page: "overview", sea: 0, parts: MODEL, code: overviewDemo },
  smallGrid: { page: "grid-terrain", sea: 0, parts: ["stage", "studio"], code: smallGridDemo },
  grid: { page: "grid-terrain", sea: 0, parts: ["stage", "studio", "data", "terrain"], code: gridDemo },
  contour: { page: "color-mapping", sea: 0, parts: ["stage", "studio", "data", "terrain", "colors"], code: contourDemo },
  light: { page: "shading", sea: 0, parts: ["stage", "studio", "data", "terrain", "colors"], code: lightDemo },
  shadow: { page: "shading", sea: 0, parts: ["stage", "studio", "data", "terrain", "colors", "land"], code: shadowDemo },
  glsl: { page: "glsl-basics", sea: 0, parts: ["stage", "data", "terrain"], code: glslDemo },
  waves: { page: "glsl-basics", sea: 0, parts: ["stage"], code: wavesDemo },
  modelWater: { page: "underwater", sea: 0, parts: MODEL, code: modelWaterDemo },
  deep: { page: "underwater", sea: SEA_COUNT, parts: ["deep", "reef"], code: deepScene },
  school: { page: "particles", sea: SEA_COUNT, parts: ["deep", "reef"], code: schoolScene },
  snow: { page: "particles", sea: 0, parts: ["stage"], code: snowDemo },
  picking: { page: "picking", sea: 0, parts: ["stage", "studio", "data", "terrain", "colors"], code: pickingDemo },
  workflow: { page: "workflow", sea: 0, parts: ["stage", "studio", "data", "terrain", "colors", "land"], code: workflowDemo },
} as const satisfies Record<string, HarborDemo>;

export type HarborDemoName = keyof typeof DEMOS;

/** デモを、つなぐ順に並べた部品の一覧にする */
export function harborDemo(name: HarborDemoName): readonly DemoPart[] {
  const { page, sea, parts, code }: HarborDemo = DEMOS[name];
  return [
    ...(sea > 0 ? seaParts(sea) : []),
    ...parts.map((key) => {
      const part = PARTS[key];
      return { name: part.name, code: part.code, shownIn: part.page === page ? undefined : titleOf(part.page) };
    }),
    { name: "組み立て", code },
  ];
}
