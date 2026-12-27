import { useState } from "react";
import { Toggle } from "../Demo";
import LighthouseScene from "./LighthouseScene";
import ModelQuiz from "./ModelQuiz";
import { FAULTS, PUZZLES, checksOf } from "./models";

const VIEW = { height: 480, camera: { position: [10, 8, 22], fov: 36 }, target: [0, 5.2, 0], distance: [8, 40] } satisfies React.ComponentProps<typeof ModelQuiz>["view"];

/** 6つの灯台から壊れた物を見分ける演習 */
export default function BrokenModels() {
  const [doubleSided, setDoubleSided] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [box, setBox] = useState(false);

  return (
    <ModelQuiz
      noun="灯台" puzzles={PUZZLES} faults={FAULTS} checksOf={checksOf} view={VIEW}
      tools={
        <div role="group" aria-label="調べる道具" className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">道具:</span>
          <Toggle label="裏側も描く" value={doubleSided} onChange={setDoubleSided} />
          <Toggle label="面の網" value={wireframe} onChange={setWireframe} />
          <Toggle label="塔に1mの箱を足す" value={box} onChange={setBox} />
        </div>
      }
    >
      {(model) => <LighthouseScene model={model} doubleSided={doubleSided} wireframe={wireframe} box={box} />}
    </ModelQuiz>
  );
}
