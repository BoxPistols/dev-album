import { useState } from "react";
import Daylight from "../Daylight";
import ModelQuiz from "../ModelQuiz";
import CraneModel from "./CraneModel";
import PoseSliders from "./PoseSliders";
import { FAULTS, PUZZLES, checksOf } from "./models";
import { REST, longest, type Pose } from "./pose";

const VIEW = { height: 480, camera: { position: [30, 14, 33], fov: 42 }, target: [0, 8.5, 6], distance: [12, 60] } satisfies React.ComponentProps<typeof ModelQuiz>["view"];

/** 6つのクレーンを動かして、壊れた物を見分ける演習 */
export default function BrokenCranes() {
  const [pose, setPose] = useState(REST);
  const change = (part: Partial<Pose>) => {
    const next = { ...pose, ...part };
    setPose({ ...next, length: Math.min(next.length, longest(next.lift)) });
  };

  return (
    <ModelQuiz
      noun="クレーン" puzzles={PUZZLES} faults={FAULTS} checksOf={checksOf} view={VIEW}
      tools={
        <>
          <PoseSliders pose={pose} onChange={change} longest={longest(pose.lift)} />
          <button type="button" onClick={() => setPose(REST)} className="rounded-md border border-border px-3 py-1.5 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground">
            書き出したときの姿勢に戻す
          </button>
        </>
      }
    >
      {(model) => (
        <>
          <Daylight reach={24} fog={[70, 150]} />
          <CraneModel key={model} model={model} pose={pose} />
          <mesh position={[4.5, 0.85, 3]} castShadow>
            <capsuleGeometry args={[0.2, 1.3, 8, 20]} />
            <meshStandardMaterial color="#e2761b" roughness={0.8} />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position-y={-0.01} receiveShadow>
            <circleGeometry args={[150, 64]} />
            <meshStandardMaterial color="#8f9590" roughness={1} />
          </mesh>
        </>
      )}
    </ModelQuiz>
  );
}
