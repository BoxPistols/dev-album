// 写実的な海の描画。素のThree.jsのスクリプトを部品に分けてあり、上から順につなぐと1本のコードとして動く。
// 各ページの本文には、ここから`excerpt`で取り出した行を載せる（本文用に書き写さない）。
import type { DemoPart } from "@/features/threejs/Demo";
import { pages } from "@/lib/navigation";
import boat from "./boat.js?raw";
import clouds from "./clouds.js?raw";
import fftDemo from "./demos/fft.js?raw";
import hdrDemo from "./demos/hdr.js?raw";
import skyDemo from "./demos/sky.js?raw";
import surfaceDemo from "./demos/surface.js?raw";
import voyageDemo from "./demos/voyage.js?raw";
import model from "./model.js?raw";
import sky from "./sky.js?raw";
import stage from "./stage.js?raw";
import tools from "./tools.js?raw";
import water from "./water.js?raw";
import waves from "./waves.js?raw";

/** 部品のコード。`excerpt`で行を取り出すときに使う */
export const SEA = { stage, sky, clouds, waves, water, tools, model, boat } as const;

/** パスの末尾で表した、海の編の後半のページ */
export type SeaPage = "sky" | "fft" | "surface" | "hdr" | "voyage";

const titleOf = (page: SeaPage) => pages.find(({ path }) => path === `/threejs/ocean/${page}`)?.title;

interface SeaPart {
  name: string;
  code: string;
  /** この部品を説明し、コードをまとめて載せるページ */
  page: SeaPage;
}

/** 読み込む順。後ろの部品は、前の部品で作った値を使う */
const PARTS: readonly SeaPart[] = [
  { name: "土台（描画先・HDRと後処理・カメラの操作）", code: stage, page: "hdr" },
  { name: "空（大気の散乱）", code: sky, page: "sky" },
  { name: "雲", code: clouds, page: "sky" },
  { name: "波（FFT）", code: waves, page: "fft" },
  { name: "海面の形と光", code: water, page: "surface" },
  { name: "物を作る道具（曲面・模様・塗装）", code: tools, page: "voyage" },
  { name: "日差しと影・空の映り込み", code: model, page: "voyage" },
  { name: "船・浮力・映り込み", code: boat, page: "voyage" },
];

/** ページごとの、使う部品の数（先頭から）と、最後につなぐ組み立てのコード */
const DEMOS: Record<SeaPage, { count: number; code: string }> = {
  sky: { count: 3, code: skyDemo },
  fft: { count: 5, code: fftDemo },
  surface: { count: 5, code: surfaceDemo },
  hdr: { count: 5, code: hdrDemo },
  voyage: { count: 8, code: voyageDemo },
};

/**
 * 先頭から`count`個の部品を、つなぐ順に並べる。
 * `page`のページで説明する部品にはコードを付けて載せ、ほかの部品には説明しているページの題名を付ける。
 */
export function seaParts(count: number, page?: SeaPage): DemoPart[] {
  return PARTS.slice(0, count).map((part) => ({
    name: part.name,
    code: part.code,
    shownIn: part.page === page ? undefined : titleOf(part.page),
  }));
}

/** ページのデモを、つなぐ順に並べた部品の一覧にする */
export function seaDemo(page: SeaPage): readonly DemoPart[] {
  const { count, code } = DEMOS[page];
  return [...seaParts(count, page), { name: "組み立て", code }];
}
