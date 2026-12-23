// 夕暮れの航路に、浮きを並べた場面。空・海・後処理は島の場面（island/）と同じ部品を使う
import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import Effects from "../island/Effects";
import Land from "../island/Land";
import Ocean from "../island/Ocean";
import Sky from "../island/Sky";
import World from "../island/World";
import Buoy from "./Buoy";
import { createKit, disposeKit } from "./kit";
import { useFloat } from "./useFloat";

/** 浮きを置く場所(x, z)。右に赤、左に緑を、奥へ向かって交互に並べる */
const PLACES = [[5.2, 6], [-6.4, -4], [6.4, -18], [-7, -32], [7, -48], [-7.4, -64]] as const;

interface BuoysProps {
  /** 浮き1つに1つずつ、灯がともっているか。長さが、浮きの数になる */
  lit: readonly boolean[];
  onToggle: (index: number) => void;
}

function Buoys({ lit, onToggle }: BuoysProps) {
  const gl = useThree((state) => state.gl);
  const kit = useMemo(createKit, []);
  useEffect(() => () => disposeKit(kit), [kit]);
  const afloat = useFloat(PLACES, 2.6);
  useFrame(() => { gl.shadowMap.needsUpdate = true; });      // 浮きは揺れ続けるので、影も描くたびに作り直す
  return lit.map((on, i) => (
    <Buoy
      key={i} position={PLACES[i]} kind={i % 2 ? "green" : "red"} lit={on}
      kit={kit} afloat={afloat[i]} onToggle={() => onToggle(i)}
    />
  ));
}

export default function BuoyScene({ lit, onToggle, wind, moving }: BuoysProps & { wind: number; moving: boolean }) {
  return (
    <World weather={{ sun: -1, azimuth: -104, cover: 0.45, haze: 1.4 }} wind={wind} lamp moving={moving}>
      <Sky />
      <Land key={lit.length} afloat>
        <Buoys lit={lit} onToggle={onToggle} />
      </Land>
      <Ocean />
      <Effects />
    </World>
  );
}
