// 基礎編と応用編の灯台。撮影台に置いた模型を、ページごとに違う面から調べる。
// 素のThree.jsのスクリプトを部品に分けてあり、上から順につなぐと1本のコードとして動く。
// 各ページの本文には、ここから`excerpt`で取り出した行を載せる（本文用に書き写さない）。
import type { DemoPart } from "@/features/threejs/Demo";
import { STAGE, STAGE_WITHOUT_VIEW } from "@/features/threejs/stage";
import { pages } from "@/lib/navigation";
import animationDemo from "./demos/animation.js?raw";
import kit from "./kit.js?raw";
import layers from "./layers.js?raw";
import maps from "./maps.js?raw";
import model from "./model.js?raw";
import buoy from "./samples/buoy.js?raw";
import loop from "./samples/loop.js?raw";
import studio from "./studio.js?raw";

/** 部品のコード。`excerpt`で行を取り出すときに使う */
export const LIGHTHOUSE = { stage: STAGE, studio, layers, maps, kit, model } as const;

/** 部品を使わず、これだけで動く短いコード。`CodePreview`に渡し、書き換えながら結果を見る */
export const SAMPLES = {
  loop,
  buoy,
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
  animation: { page: "basics/animation", parts: MODEL, code: animationDemo },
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
