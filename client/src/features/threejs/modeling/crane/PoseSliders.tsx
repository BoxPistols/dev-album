import ParameterSlider from "../../ParameterSlider";
import { RANGES, type Pose } from "./pose";

interface PoseSlidersProps {
  pose: Pose;
  onChange: (change: Partial<Pose>) => void;
  /** ロープの長さの上限。腕の角度で変えるときに渡す */
  longest?: number;
}

/** 旋回・腕・ロープのスライダー */
export default function PoseSliders({ pose, onChange, longest = RANGES.length[1] }: PoseSlidersProps) {
  return (
    <div role="group" aria-label="クレーンの動き" className="space-y-3">
      <ParameterSlider label="旋回" value={pose.turn} min={RANGES.turn[0]} max={RANGES.turn[1]} step={1} unit="度" onChange={(turn) => onChange({ turn })} />
      <ParameterSlider label="腕の角度" value={pose.lift} min={RANGES.lift[0]} max={RANGES.lift[1]} step={1} unit="度" onChange={(lift) => onChange({ lift })} />
      <ParameterSlider label="ロープの長さ" value={pose.length} min={RANGES.length[0]} max={longest} step={0.1} unit="m" onChange={(length) => onChange({ length })} />
    </div>
  );
}
