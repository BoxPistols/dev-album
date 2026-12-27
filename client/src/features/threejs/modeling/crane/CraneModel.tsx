import { useLayoutEffect, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import { Mesh } from "three";
import type { CraneName } from "./models";
import { applyPose, findJoints, type Pose } from "./pose";

/** GLBのクレーン。読み込んだ物はページの中で使い回されるので、写しを作ってから動かす */
export default function CraneModel({ model = "crane", pose }: { model?: CraneName; pose: Pose }) {
  const { scene } = useGLTF(`/models/blender/crane/${model}.glb`, false);     // falseは、Dracoの圧縮を使わない指定
  const { copy, joints } = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((part) => {
      if (part instanceof Mesh) part.castShadow = part.receiveShadow = true;
    });
    return { copy, joints: findJoints(copy) };
  }, [scene]);

  useLayoutEffect(() => applyPose(joints, pose), [joints, pose]);
  return <primitive object={copy} />;
}
