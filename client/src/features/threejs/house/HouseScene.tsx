import { ContactShadows, GradientTexture, GradientType } from "@react-three/drei";
import House from "./House";
import { Dusk, Studio } from "./Rooms";

export type Room = "none" | "studio" | "dusk";

interface HouseSceneProps {
  /** 模型を囲む部屋。周りから届く光と、映り込む物を決める */
  room: Room;
  /** 台との境目に、濃い影を足す */
  contact: boolean;
  /** 部品の名前の札を出す */
  labels: boolean;
  moving: boolean;
}

/** 撮影台に置いた、灯台守の家 */
export default function HouseScene({ room, contact, labels, moving }: HouseSceneProps) {
  const evening = room === "dusk";
  return (
    <>
      {!evening && <color attach="background" args={["#d8d4cd"]} />}
      {room === "studio" && <Studio />}
      {room === "dusk" && <Dusk />}
      <directionalLight
        position={[-3.4, 7, 3.4]} intensity={evening ? 0.15 : 3} color={evening ? "#9db8ff" : "#fff2e0"}
        castShadow shadow-mapSize={2048} shadow-radius={6} shadow-bias={-0.0004} shadow-normalBias={0.01}
        shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3}
      />
      <House moving={moving} evening={evening} labels={labels} />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.01} receiveShadow>
        <circleGeometry args={[9, 96]} />
        <meshStandardMaterial color={evening ? "#2b2c38" : "#d3d2ce"} roughness={evening ? 0.6 : 0.9} transparent>
          {/* 床の縁を透かして、背景との境目を消す */}
          <GradientTexture
            attach="alphaMap" type={GradientType.Radial} size={512}
            stops={[0.35, 1]} colors={["#ffffff", "#000000"]}
          />
        </meshStandardMaterial>
      </mesh>
      {contact && <ContactShadows position-y={-0.005} scale={7} resolution={1024} blur={1.6} far={1.2} opacity={0.75} />}
    </>
  );
}
