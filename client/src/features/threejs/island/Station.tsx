// 灯台と家：GLBを読み込み、明かりをともす
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useGraph, useThree } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { exposureFor } from "./sky";
import { PLACES } from "./terrain";
import { useWorld } from "./World";

const SCALE = 4.6;   // 模型の1を、4.6mとして置く（扉の高さが約2.3mになる）
const TOWER = "/models/lighthouse.glb", HOUSE = "/models/keeper-house.glb";
const WARM = new THREE.Color(1, 0.62, 0.26);

/** 模型を読み込み、写しを返す。同じURLの模型は、ほかのページとも同じ物を使い回す。大きさや材質を変える前に写しを作る */
function useModel(url: string) {
  const { scene: shared, animations } = useGLTF(url, false);
  const scene = useMemo(() => {
    const copy = shared.clone(), own = new Map<THREE.Material, THREE.Material>();
    copy.traverse((part) => {                                            // clone()は材質を写さないので、1つずつ写す
      if (!(part instanceof THREE.Mesh)) return;
      if (!own.has(part.material)) own.set(part.material, part.material.clone());
      part.material = own.get(part.material);
    });
    return copy;
  }, [shared]);
  return { scene, animations, ...useGraph(scene) };
}

/** 明かりの色と強さを、名前で選んだ材質に入れる */
function glow(materials: Record<string, THREE.Material>, name: string, strength: number) {
  const material = materials[name];
  if (!(material instanceof THREE.MeshStandardMaterial)) return;
  material.emissive.copy(WARM);
  material.emissiveIntensity = strength;
}

/** 回る光の筋。空気中のちりに散った光なので、奥の景色に足し合わせる */
const beamMaterial = () => new THREE.ShaderMaterial({
  uniforms: { uPower: { value: 0 } },
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, premultipliedAlpha: true,
  vertexShader: /* glsl */ `
    varying vec3 vNormal, vView; varying float vFar;
    void main() {
      vec4 p = modelViewMatrix * vec4(position, 1.0);
      vNormal = normalMatrix * normal; vView = -p.xyz; vFar = uv.y;    // vFarは、灯からの遠さ（0〜1）
      gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: /* glsl */ `
    uniform float uPower; varying vec3 vNormal, vView; varying float vFar;
    void main() {
      float thick = abs(dot(normalize(vNormal), normalize(vView)));    // 筒を見通す長さ。縁ほど短い
      float away = clamp(vFar, 0.0, 1.0);                              // 面を真横から見ると、0〜1の外の値が来る
      gl_FragColor = vec4(vec3(1.0, 0.74, 0.42) * uPower * thick * thick * exp(-away * 3.2) * (1.0 - away), 0.0);   // 透明度を0にすると、色だけが足される
      #ifdef TONE_MAPPING
        gl_FragColor.rgb *= 0.4;   // 後処理を外すと、画面の色に直した後の絵へ足す。その分だけ弱める
      #endif
    }`,
});

export default function Station() {
  const gl = useThree((state) => state.gl);
  const { lamp, moving, time, weather } = useWorld();
  const tower = useModel(TOWER), house = useModel(HOUSE);
  const beams = useRef<THREE.Group>(null);
  const { actions, mixer } = useAnimations(house.animations, house.scene);

  const air = useMemo(beamMaterial, []);
  const cone = useMemo(() => new THREE.CylinderGeometry(9, 0.45, 150, 48, 1, true).translate(0, 75, 0), []);
  useEffect(() => () => { air.dispose(); cone.dispose(); }, [air, cone]);

  useEffect(() => {
    for (const { scene } of [tower, house]) scene.traverse((part) => {
      if (part instanceof THREE.Mesh) part.castShadow = part.receiveShadow = part.material.name !== "glass";
    });
    house.nodes.Board.visible = false;                                 // 飾り台の板は、島では使わない
    gl.shadowMap.needsUpdate = true;
    Object.values(actions).forEach((action) => action?.play());
  }, [gl, tower, house, actions]);
  useEffect(() => {
    mixer.timeScale = moving ? 1 : 0;                                  // 風見と吊り灯も、場面と一緒に止める
  }, [mixer, moving]);

  // 明かりは、まわりが暗いほど明るく写る。そのまま掛けると夜に白く飛ぶので、平方根で抑える
  const bright = lamp ? Math.sqrt(exposureFor(weather.sun)) : 0;
  useEffect(() => {
    glow(tower.materials, "lamp", 26 * bright);
    glow(tower.materials, "pane", 0.6 * bright);
    glow(house.materials, "pane", 0.7 * bright);
    glow(house.materials, "lamp", 9 * bright);
    air.uniforms.uPower.value = 0.13 * bright;
  }, [tower, house, air, bright]);

  useFrame(() => { if (beams.current) beams.current.rotation.y = time.value * 0.35; });

  const { lighthouse, house: home } = PLACES, lampAt = (tower.nodes.Lighthouse.position.y + tower.nodes.Lamp.position.y) * SCALE;
  return (
    <>
      <group position={[lighthouse.x, lighthouse.y - 0.25, lighthouse.z]}>
        <primitive object={tower.scene} scale={SCALE} />
        <group ref={beams} position-y={lampAt} visible={lamp}>
          {[1, -1].map((side) => <mesh key={side} geometry={cone} material={air} rotation-z={(-side * Math.PI) / 2} />)}
        </group>
      </group>
      <group position={[home.x, home.y - 0.12, home.z]} rotation-y={-0.12}>
        <primitive object={house.scene} scale={SCALE} />
        <pointLight position={[-0.4, 2.9, 4.6]} color={WARM} intensity={13 * bright} distance={18} />
      </group>
    </>
  );
}

useGLTF.preload(TOWER, false);
useGLTF.preload(HOUSE, false);
