import { MathUtils, type Object3D, type Vector3 } from "three";

/** クレーンの姿勢。角度は度、長さはメートル */
export interface Pose {
  /** 旋回。上から見て反時計回りが正 */
  turn: number;
  /** 腕の角度。水平が0 */
  lift: number;
  /** ロープの長さ */
  length: number;
}

/** 書き出したときの姿勢 */
export const REST: Pose = { turn: 0, lift: 0, length: 4 };

/** それぞれの動く範囲。仕様（SPEC.md）の「動かし方」に合わせる */
export const RANGES = { turn: [-180, 180], lift: [0, 60], length: [2, 18] } as const;

/** 動かす部品と、読み込んだときのフックの高さ */
export interface Joints {
  turntable: Object3D;
  boom: Object3D;
  tip: Object3D;
  rope: Object3D;
  hook: Object3D;
  hookRest: Vector3;
}

/** 部品を、名前で取り出す */
export function findJoints(crane: Object3D): Joints {
  const get = (name: string) => {
    const part = crane.getObjectByName(name);
    if (!part) throw new Error(`クレーンの部品「${name}」が見つからない`);
    return part;
  };
  const hook = get("Hook");
  return { turntable: get("Turntable"), boom: get("Boom"), tip: get("Tip"), rope: get("Rope"), hook, hookRest: hook.position.clone() };
}

/** 仕様の「動かし方」のとおりに、部品を動かす */
export function applyPose({ turntable, boom, tip, rope, hook, hookRest }: Joints, { turn, lift, length }: Pose) {
  turntable.rotation.y = MathUtils.degToRad(turn);
  boom.rotation.x = -MathUtils.degToRad(lift);   // 腕はプラスZを向くので、上げるのはマイナス回り
  tip.rotation.x = MathUtils.degToRad(lift);     // 腕と逆に回して、ロープを真下に向ける
  rope.scale.y = length / REST.length;
  hook.position.y = hookRest.y + REST.length - length;
}

/** 腕の先の位置と、フックの原点の位置。模型の寸法（仕様の原点）から計算する */
export function hookAt({ turn, lift, length }: Pose) {
  const angle = MathUtils.degToRad(turn), slope = MathUtils.degToRad(lift);
  const reach = 1.5 + 16 * Math.cos(slope), top = 8 + 16 * Math.sin(slope);
  return { x: reach * Math.sin(angle), y: top - length, z: reach * Math.cos(angle), reach, top };
}

/** その腕の角度で、フックが地面に当たらないロープの長さの上限 */
export const longest = (lift: number) => Math.min(RANGES.length[1], Math.floor(hookAt({ ...REST, lift }).top - 2));
