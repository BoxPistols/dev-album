// 岸辺：陸までの距離の画像と、水面で折り返したカメラから見た陸の画像。海面が、泡と映り込みに使う
import * as THREE from "three";
import { drawPass, hdrTarget, makePass } from "./passes";

/** 水面に映る物を入れる層。映り込みを描くカメラは、この層だけを見る */
export const LAND_LAYER = 1;
/** 陸までの距離を測る物を入れる層。光の筋のような、向こうの透ける物は入れない */
export const SOLID_LAYER = 2;
const AREA = 150, REACH = 14;   // 距離の画像が覆う一辺と、測る距離の上限（m）

// 陸までの距離：まわりの点を渦巻きの順に調べ、陸に当たった点のうち、いちばん近い物を残す
const DISTANCE = /* glsl */ `
  uniform sampler2D tMask; uniform float uArea, uReach; in vec2 vUv; out vec4 o;
  void main() {
    float best = uReach;
    for (int i = 0; i < 420; i++) {
      float r = uReach * sqrt(float(i) / 420.0), a = float(i) * 2.39996323;
      if (r < best && textureLod(tMask, vUv + vec2(cos(a), sin(a)) * r / uArea, 0.0).r > 0.5) best = r;
    }
    o = vec4(best / uReach, 0.0, 0.0, 1.0);
  }`;

export type Shore = ReturnType<typeof createShore>;

export function createShore(gl: THREE.WebGLRenderer, modest: boolean) {
  const size = modest ? 256 : 512;
  const mask = new THREE.WebGLRenderTarget(size, size);
  const distance = hdrTarget(size, size);
  const mirror = hdrTarget(1, 1, { depthBuffer: true, samples: modest ? 0 : 4, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const uniforms = {
    tShore: { value: distance.texture }, uShore: { value: new THREE.Vector2(AREA, REACH) },
    tMirror: { value: mirror.texture }, uMirrorView: { value: new THREE.Matrix4() }, uLand: { value: 0 }, uShoal: { value: 1 },
  };
  const measure = makePass(DISTANCE, { tMask: { value: mask.texture }, uArea: { value: AREA }, uReach: { value: REACH } });
  const above = new THREE.OrthographicCamera(-AREA / 2, AREA / 2, AREA / 2, -AREA / 2, 0, 60);
  const mirrored = new THREE.PerspectiveCamera(), screen = new THREE.Vector2(), facing = new THREE.Vector3();
  above.layers.set(SOLID_LAYER);
  mirrored.layers.set(LAND_LAYER);

  /** 陸だけを描く。影の画像は、画面を描くときに作り直すので、ここでは前の物を使う */
  function drawLand(scene: THREE.Scene, camera: THREE.Camera, target: THREE.WebGLRenderTarget) {
    const before = gl.getRenderTarget(), { background } = scene, { needsUpdate } = gl.shadowMap;
    gl.shadowMap.needsUpdate = false;
    scene.background = null;
    gl.setRenderTarget(target);
    gl.setClearColor(0x000000, 0);
    gl.clear();
    gl.render(scene, camera);
    gl.setRenderTarget(before);
    scene.background = background;
    gl.shadowMap.needsUpdate = needsUpdate;
  }

  return {
    uniforms,
    /** 真上から海面より上の陸を撮り、陸までの距離の画像を作る。陸の形が変わったときに呼ぶ。afloatは、浮かぶ物（まわりに浅瀬が無い）か */
    measure(scene: THREE.Scene, afloat = false) {
      above.position.set(0, 60, 0);
      above.up.set(0, 0, 1);                                 // 画像の縦を、z軸にそろえる
      above.lookAt(0, 0, 0);
      above.updateMatrixWorld();
      scene.overrideMaterial = white;
      drawLand(scene, above, mask);
      scene.overrideMaterial = null;
      drawPass(gl, measure, distance);
      uniforms.uLand.value = 1;
      uniforms.uShoal.value = afloat ? 0 : 1;
    },
    /** 陸を取り除いたことを伝える */
    clear() {
      uniforms.uLand.value = 0;
    },
    /** 水面で折り返した位置のカメラから、陸を描く */
    reflect(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
      if (!uniforms.uLand.value) return;
      const { x, y, z } = camera.position;
      camera.getWorldDirection(facing);
      mirrored.position.set(x, -y, z);
      mirrored.up.set(0, -1, 0);
      mirrored.lookAt(x + facing.x, -y - facing.y, z + facing.z);
      mirrored.projectionMatrix.copy(camera.projectionMatrix);
      mirrored.updateMatrixWorld();
      uniforms.uMirrorView.value.multiplyMatrices(mirrored.projectionMatrix, mirrored.matrixWorldInverse);
      clipBelowWater(mirrored);
      gl.getDrawingBufferSize(screen);
      mirror.setSize(Math.ceil(screen.x / 2), Math.ceil(screen.y / 2));
      drawLand(scene, mirrored, mirror);
    },
    dispose() {
      [mask, distance, mirror, white, measure].forEach((item) => item.dispose());
    },
  };
}

const water = new THREE.Plane(), clip = new THREE.Vector4(), corner = new THREE.Vector4();
/** 海面より下の部分が映らないように、カメラの手前の面を、海面に合わせて傾ける */
function clipBelowWater(camera: THREE.PerspectiveCamera) {
  water.setComponents(0, 1, 0, 0.05).applyMatrix4(camera.matrixWorldInverse);
  const p = camera.projectionMatrix.elements;
  clip.set(water.normal.x, water.normal.y, water.normal.z, water.constant);
  corner.set((Math.sign(clip.x) + p[8]) / p[0], (Math.sign(clip.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
  clip.multiplyScalar(2 / clip.dot(corner));
  [p[2], p[6], p[10], p[14]] = [clip.x, clip.y, clip.z + 1, clip.w];
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
