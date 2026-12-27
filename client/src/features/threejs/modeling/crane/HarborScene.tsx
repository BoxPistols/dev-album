import { useMemo } from "react";
import { ExtrudeGeometry, Path, Shape } from "three";
import Daylight from "../Daylight";
import CraneModel from "./CraneModel";
import { BRIDGE, CARGO, DECK, HOLD, HULL, QUAY_EDGE, WATER, landing, loadedIn, nextTarget, type Harbor, type Spot } from "./cargo";
import { hookAt } from "./pose";

const COLORS = ["#b4552d", "#2f6f8f", "#8a7a2e"];
const KEEL = -3;

/** 船体。上から見た輪郭に船倉の穴をあけて、上へ押し出す */
function useHull() {
  return useMemo(() => {
    const [left, right] = HULL.x, middle = (left + right) / 2;
    const outline = new Shape();
    // 押し出しは奥（Z）へ伸びるので、あとでX軸まわりに起こす。輪郭のYは、世界のマイナスZになる
    outline.moveTo(left, -HULL.z[1]).lineTo(right, -HULL.z[1]).lineTo(right, -HULL.z[0])
      .quadraticCurveTo(right, 21, middle, 25).quadraticCurveTo(left, 21, left, -HULL.z[0]).closePath();
    const hold = new Path();
    hold.moveTo(HOLD.x[0], -HOLD.z[1]).lineTo(HOLD.x[1], -HOLD.z[1]).lineTo(HOLD.x[1], -HOLD.z[0]).lineTo(HOLD.x[0], -HOLD.z[0]).closePath();
    outline.holes.push(hold);
    return new ExtrudeGeometry(outline, { depth: DECK - KEEL, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, KEEL, 0);
  }, []);
}

const middle = ([low, high]: readonly [number, number]) => (low + high) / 2;
const size = ([low, high]: readonly [number, number]) => high - low;

function Ship() {
  const hull = useHull();
  return (
    <group>
      {/* 押し出した形の材質は、1つ目が上下の面、2つ目が側面 */}
      <mesh geometry={hull} castShadow receiveShadow>
        <meshStandardMaterial attach="material-0" color="#8c4a3a" roughness={0.8} />
        <meshStandardMaterial attach="material-1" color="#26323d" roughness={0.6} />
      </mesh>
      <mesh position={[middle(HOLD.x), HOLD.floor - 0.1, 0]} receiveShadow>
        <boxGeometry args={[size(HOLD.x), 0.2, size(HOLD.z)]} />
        <meshStandardMaterial color="#6d6f6c" roughness={0.9} />
      </mesh>
      <mesh position={[middle(BRIDGE.x), middle(BRIDGE.y), middle(BRIDGE.z)]} castShadow receiveShadow>
        <boxGeometry args={[size(BRIDGE.x), size(BRIDGE.y), size(BRIDGE.z)]} />
        <meshStandardMaterial color="#dfe1dc" roughness={0.6} />
      </mesh>
      {/* 窓の帯と、屋根。帯は壁より少しだけ外に出して、四方に見せる */}
      <mesh position={[middle(BRIDGE.x), BRIDGE.y[1] - 1.1, middle(BRIDGE.z)]}>
        <boxGeometry args={[size(BRIDGE.x) + 0.06, 0.9, size(BRIDGE.z) + 0.06]} />
        <meshStandardMaterial color="#1f3442" roughness={0.2} metalness={0.3} />
      </mesh>
      <mesh position={[middle(BRIDGE.x), BRIDGE.y[1] - 0.08, middle(BRIDGE.z)]} castShadow>
        <boxGeometry args={[size(BRIDGE.x) + 0.4, 0.2, size(BRIDGE.z) + 0.4]} />
        <meshStandardMaterial color="#8c4a3a" roughness={0.8} />
      </mesh>
    </group>
  );
}

/** 荷物。角の柱と帯を付けた木箱 */
function Cargo({ spot, color }: { spot: Spot; color: string }) {
  const { width, height } = CARGO, edge = width / 2 - 0.09;
  return (
    <group position={[spot.x, spot.y, spot.z]}>
      <mesh position-y={height / 2} castShadow receiveShadow>
        <boxGeometry args={[width - 0.08, height - 0.04, width - 0.08]} />
        <meshStandardMaterial color={color} roughness={0.75} />
      </mesh>
      {[[-edge, -edge], [-edge, edge], [edge, -edge], [edge, edge]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x!, height / 2, z!]} castShadow>
          <boxGeometry args={[0.18, height, 0.18]} />
          <meshStandardMaterial color="#d9d3c5" roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

/** フックから、荷物の上の四隅へ張る綱 */
function Slings({ harbor, held }: { harbor: Harbor; held: number }) {
  const hook = hookAt(harbor.pose), spot = harbor.cargos[held]!, edge = CARGO.width / 2 - 0.1;
  const from = [hook.x, hook.y - 0.8, hook.z] as const;
  return [[-edge, -edge], [-edge, edge], [edge, -edge], [edge, edge]].map(([x, z]) => {
    const way = [spot.x + x! - from[0], spot.y + CARGO.height - from[1], spot.z + z! - from[2]] as const;
    const length = Math.hypot(...way);
    // 円柱はY軸に沿っているので、Yを綱の向きに合わせる。綱は必ず下を向く
    return (
      <group key={`${x}${z}`} position={from} rotation={[0, Math.atan2(way[0], way[2]), 0]}>
        <mesh rotation-x={Math.acos(way[1] / length)} position={[0, way[1] / 2, Math.hypot(way[0], way[2]) / 2]}>
          <cylinderGeometry args={[0.03, 0.03, length, 8]} />
          <meshStandardMaterial color="#2b2b2b" roughness={0.8} />
        </mesh>
      </group>
    );
  });
}

/** 床に描く四角い枠 */
function Frame({ at, width, color }: { at: Spot; width: number; color: string }) {
  return (
    <mesh position={[at.x, at.y + 0.03, at.z]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
      <ringGeometry args={[(width / 2) * Math.SQRT2 - 0.2, (width / 2) * Math.SQRT2, 4]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
}

/** 岸壁・船・荷物と、クレーン */
export default function HarborScene({ harbor }: { harbor: Harbor }) {
  const { pose, cargos, held } = harbor;
  const hook = hookAt(pose), target = nextTarget(harbor), floor = landing(harbor);
  const top = target && (held === null ? target.spot.y + CARGO.height : target.spot.y);
  return (
    <>
      <Daylight reach={27} center={[5, 0, 2]} fog={[80, 170]} />
      <CraneModel pose={pose} />
      <Ship />
      {cargos.map((spot, at) => <Cargo key={COLORS[at]} spot={spot} color={COLORS[at]!} />)}
      {held !== null && <Slings harbor={harbor} held={held} />}
      {target && top !== undefined && loadedIn(harbor) < cargos.length && <Frame at={{ ...target.spot, y: top }} width={CARGO.width} color="#ffd23f" />}
      <mesh position={[hook.x, floor + 0.05, hook.z]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.35, 0.55, 32]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      <mesh position={[QUAY_EDGE - 75, -5, 0]} receiveShadow>
        <boxGeometry args={[150, 10, 300]} />
        <meshStandardMaterial color="#8f9590" roughness={1} />
      </mesh>
      <mesh position={[QUAY_EDGE - 0.25, 0.005, 0]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[0.5, 300]} />
        <meshStandardMaterial color="#c9a227" roughness={0.9} />
      </mesh>
      <mesh position={[QUAY_EDGE + 100, WATER, 0]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[200, 300]} />
        <meshStandardMaterial color="#2e5562" roughness={0.25} metalness={0.1} />
      </mesh>
    </>
  );
}
