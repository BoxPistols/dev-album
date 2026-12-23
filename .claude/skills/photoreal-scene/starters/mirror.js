// ---- 平らな面への映り込み：濡れた路面・磨いた床・静かな水たまり・机の天板で使う ----
// 環境の画像（starters/lamps.jsのupdateSurroundings）は、周りを遠くにある物として扱うので、すぐ近くの物の足もとは映せない。
// ここでは、面の下から見上げた場面をもう1回描いて、その絵を貼る。sea/stage.jsの後につなぐ
/**
 * 高さyの水平な面meshに、周りを映す。材質はMeshStandardMaterialかMeshPhysicalMaterial。sizeは、映る絵の解像度の割合。
 * 返り値のupdate()を、毎フレーム、カメラを動かした後に呼ぶ。面を1つ増やすごとに、場面をもう1回描くので、1〜2枚に絞る
 */
function makeMirror(mesh, { y = 0, size = 0.5, hide = [] } = {}) {
  const unseen = [mesh, ...hide];                                  // 自分自身は映さない。描き込む先の絵を、同時に読むことになる
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: LIGHT ? 0 : 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const eye = new THREE.PerspectiveCamera(), above = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -y)], at = new THREE.Vector3();
  const uniforms = { tMirror: { value: target.texture }, uMirror: { value: new THREE.Matrix4() } };
  const shot = new THREE.Vector2();
  // 明るく小さい照明は、映る絵では1画素より小さくなる。視点が動くと、写る枚と写らない枚が出て、床全体が明滅する。
  // 映すときだけ明るさを抑え、輪郭を4点で調べる（samples）と、明るさがなめらかに変わる
  const DIM = 40, shining = typeof lamps === 'undefined' ? [] : lamps;
  joinMirror(mesh.material, uniforms);
  return {
    update() {
      renderer.getDrawingBufferSize(shot).multiplyScalar(size).floor();
      if (target.width !== shot.x || target.height !== shot.y) target.setSize(Math.max(4, shot.x), Math.max(4, shot.y));
      camera.getWorldDirection(at).add(camera.position);
      eye.position.set(camera.position.x, 2 * y - camera.position.y, camera.position.z);   // 面をはさんで反対側の目
      eye.lookAt(at.x, 2 * y - at.y, at.z);
      eye.updateMatrixWorld();
      eye.projectionMatrix.copy(camera.projectionMatrix); eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      uniforms.uMirror.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
      const seen = unseen.map((o) => o.visible), keep = [renderer.getRenderTarget(), renderer.shadowMap.autoUpdate];
      unseen.forEach((o) => { o.visible = false; });
      shining.forEach(({ face, tint, power }) => face.material.color.copy(tint).multiplyScalar(Math.min(power, DIM)));
      renderer.clippingPlanes = above; renderer.shadowMap.autoUpdate = false;      // 面より下の物は映さない。影は描き直さない
      renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, eye);
      renderer.setRenderTarget(keep[0]); renderer.shadowMap.autoUpdate = keep[1]; renderer.clippingPlanes = [];
      unseen.forEach((o, i) => { o.visible = seen[i]; });
      shining.forEach((lamp) => lamp.set(lamp.power));
    },
  };
}
// 環境の画像の代わりとしてつなぐ。見る角度と粗さによる強さの違いは、three.jsの式がそのまま掛かる
function joinMirror(material, uniforms) {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (s, r) => {
    before.call(material, s, r);
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMirrorAt;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvMirrorAt = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMirrorAt; uniform sampler2D tMirror; uniform mat4 uMirror;
      vec3 mirrorAt(vec3 p, vec3 n, float rough) {
        vec4 q = uMirror * vec4(p, 1.0);
        vec2 uv = q.xy / q.w + n.xz * vec2(0.12, 0.3);                        // 面の傾きの分だけ、映る場所がずれる
        // 粗い面の反射は、縦に長く伸びる。縦に並べた点の平均で表す
        float tall = rough * 0.55, lod = log2(1.0 + rough * 40.0);
        vec3 sum = vec3(0.0); float total = 0.0;
        for (int i = -4; i <= 4; i++) {
          float a = float(i) / 4.0, w = exp(-2.0 * a * a);
          sum += w * min(textureLod(tMirror, clamp(uv + vec2(0.0, a * tall), 0.002, 0.998), lod).rgb, vec3(40.0)); total += w;
        }
        return sum / total;
      }`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        radiance = mirrorAt(vMirrorAt, inverseTransformDirection(normal, viewMatrix), material.roughness);`);
  };
  material.needsUpdate = true;
}
