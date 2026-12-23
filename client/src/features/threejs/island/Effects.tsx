// 後処理：強い光のにじみ・画面の明るさへの変換・周辺の減光
import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, Noise, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { useWorld } from "./World";

export default function Effects() {
  const { modest } = useWorld();
  return (
    <EffectComposer multisampling={modest ? 0 : 4}>
      <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.4} intensity={0.55} />
      <ToneMapping />
      <HueSaturation saturation={0.14} />
      <BrightnessContrast contrast={0.1} />
      <Vignette offset={0.32} darkness={0.42} />
      <Noise premultiply opacity={0.03} />
      {modest ? <SMAA /> : <></>}
    </EffectComposer>
  );
}
