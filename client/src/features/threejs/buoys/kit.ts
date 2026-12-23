// 浮きに使う形と材質の一式。1組だけ作り、何個並べても使い回す
import * as THREE from "three";
import { fenderShape, fittingShape, frameShape, hullShape, lensShape, markShape, paintMaps, panelShape } from "./shapes";

export function createKit() {
  const painted = (color: string) => ({
    hull: new THREE.MeshPhysicalMaterial({ ...paintMaps(color, 0.6, null), clearcoat: 0.25, clearcoatRoughness: 0.4 }),
    mark: new THREE.MeshPhysicalMaterial({ ...paintMaps(color, 0, [0.42, 0.62]), side: THREE.DoubleSide, clearcoat: 0.25, clearcoatRoughness: 0.4 }),
  });
  return {
    hull: hullShape(), fender: fenderShape(), frame: frameShape(), fitting: fittingShape(),
    panel: panelShape(), lens: lensShape(), cone: markShape("cone"), can: markShape("can"),
    red: painted("#a3170f"), green: painted("#0b6b3f"),
    steel: new THREE.MeshStandardMaterial({ color: "#8f9498", roughness: 0.55, metalness: 0.75 }),
    dark: new THREE.MeshStandardMaterial({ color: "#2a2d30", roughness: 0.6, metalness: 0.4 }),
    rubber: new THREE.MeshStandardMaterial({ color: "#17191a", roughness: 0.9 }),
    solar: new THREE.MeshPhysicalMaterial({ color: "#0c1730", roughness: 0.22, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }),
  };
}
export type Kit = ReturnType<typeof createKit>;

/** 形・材質・画像を、GPUから消す */
export function disposeKit(kit: Kit) {
  for (const item of Object.values(kit)) {
    if (item instanceof THREE.BufferGeometry || item instanceof THREE.Material) item.dispose();
    else [item.hull, item.mark].forEach((material) => { material.map?.dispose(); material.roughnessMap?.dispose(); material.dispose(); });
  }
}
