// 場面で共有する物：天気・時刻・空と波の計算・岸辺の画像。どの部品も、useWorldで受け取る
import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { isModest } from "./passes";
import { createShore, type Shore } from "./shore";
import { createSky, type Sky, type Weather } from "./sky";
import { createWaves, type Waves } from "./waves";

interface Shared {
  weather: Weather;
  /** 風速（m/s） */
  wind: number;
  /** 灯台と家の明かりをともすか */
  lamp: boolean;
  /** 動かしてよいか。falseの間は、時刻も模型の動きも止める */
  moving: boolean;
  /** 場面の時刻（秒）。止めている間は進まない。シェーダーにもそのまま渡す */
  time: { value: number };
  sky: Sky;
  waves: Waves;
  shore: Shore;
  /** 計算の量を控える端末か */
  modest: boolean;
}

const WorldContext = createContext<Shared | null>(null);

export function useWorld(): Shared {
  const shared = useContext(WorldContext);
  if (!shared) throw new Error("useWorldは、<World>の中で使います");
  return shared;
}

interface WorldProps extends Pick<Shared, "weather" | "wind" | "lamp" | "moving"> {
  children: ReactNode;
}

/** 空・波・岸辺の計算を1組だけ作り、中の部品に配る */
export default function World({ weather, wind, lamp, moving, children }: WorldProps) {
  const gl = useThree((state) => state.gl);
  const made = useMemo(() => {
    const modest = isModest(gl), sky = createSky(gl, modest);
    return { modest, sky, waves: createWaves(gl, modest), shore: createShore(gl, modest), time: sky.uniforms.uTime as { value: number } };
  }, [gl]);

  useEffect(() => () => {                                    // 画面から消えるときに、GPUに置いた物を捨てる
    made.sky.dispose();
    made.waves.dispose();
    made.shore.dispose();
  }, [made]);

  useFrame((_, delta) => {
    if (moving) made.time.value += Math.min(delta, 0.1);     // 裏のタブから戻った直後の、長い間隔を1コマ分に縮める
  }, -3);

  return <WorldContext.Provider value={{ ...made, weather, wind, lamp, moving }}>{children}</WorldContext.Provider>;
}
