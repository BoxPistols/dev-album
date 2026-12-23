// 夕暮れの海に立つ、灯台の島。値を受け取り、部品を組み立てる
import Effects from "./Effects";
import Island from "./Island";
import Land from "./Land";
import Ocean from "./Ocean";
import Sky from "./Sky";
import Spray from "./Spray";
import Station from "./Station";
import World from "./World";

export interface IslandSceneProps {
  /** 太陽の高さ（度） */
  sun: number;
  /** 風速（m/s） */
  wind: number;
  /** 明かりをともすか */
  lamp: boolean;
  /** 動かすか。falseの間は、時刻を止める */
  moving: boolean;
  /** 置く部品。役割を確かめるときに、1つずつ外せる */
  parts?: { ocean: boolean; land: boolean; effects: boolean };
}

const ALL = { ocean: true, land: true, effects: true };

export default function IslandScene({ sun, wind, lamp, moving, parts = ALL }: IslandSceneProps) {
  return (
    <World weather={{ sun, azimuth: -118, cover: 0.2, haze: 1.3, overhead: [22, 5] }} wind={wind} lamp={lamp} moving={moving}>
      <Sky />
      {parts.land && (
        <Land>
          <Island />
          <Station />
        </Land>
      )}
      {parts.ocean && <Ocean />}
      {parts.ocean && parts.land && <Spray />}
      {parts.effects && <Effects />}
    </World>
  );
}
