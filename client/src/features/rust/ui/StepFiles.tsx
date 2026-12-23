import { useMemo } from "react";
import Files from "@/features/course/ui/StepFiles";
import { filesOf } from "../core/step-files";

/** このページを終えた時点の、プロジェクトの全ファイル */
export default function StepFiles({
  step,
}: {
  /** tutorials/rustの下のフォルダ */
  step: string;
}) {
  const files = useMemo(() => filesOf(step), [step]);
  return <Files files={files} folder={`rust/${step}`} />;
}
