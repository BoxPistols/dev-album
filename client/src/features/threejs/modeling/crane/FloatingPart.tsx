import { useState } from "react";
import { NeutralToneMapping } from "three";
import { Toggle } from "../../Demo";
import R3fDemo from "../../R3fDemo";
import Daylight from "../Daylight";
import CraneModel from "./CraneModel";
import { REST } from "./pose";

/** 4回目のクレーンの運転室。壁から離れて浮いた、扉の取っ手を見る */
export default function FloatingPart() {
  const [marked, setMarked] = useState(false);
  return (
    <R3fDemo
      title="4回目のクレーンの運転室"
      height={420}
      still
      camera={{ position: [2.52, 7.3, 3.3], fov: 24 }}
      target={[2.5, 7.16, 1.45]}
      distance={[1, 14]}
      gl={{ toneMapping: NeutralToneMapping }}
      controls={<Toggle label="浮いた取っ手に印を付ける" value={marked} onChange={setMarked} />}
    >
      {() => (
        <>
          <Daylight center={[0, 6, 0]} />
          <CraneModel model="floating" pose={REST} />
          {marked && (
            <mesh position={[2.51, 7.15, 1.45]}>
              <boxGeometry args={[0.12, 0.12, 0.4]} />
              <meshBasicMaterial color="#2563eb" wireframe toneMapped={false} />
            </mesh>
          )}
        </>
      )}
    </R3fDemo>
  );
}
