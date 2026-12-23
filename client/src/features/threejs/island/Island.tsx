// 島：割れた岩の台地に、草を生やす。色とざらつきは、立体のノイズの画像から画素ごとに決める
import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { paintRock, ROCK_TILE, rockTarget } from "./rock";
import { buildTerrain, grassSpots } from "./terrain";
import { useWorld } from "./World";

const GROUND_GLSL = /* glsl */ `
  const float ROCK_TILE = ${ROCK_TILE.toFixed(2)};
  uniform sampler3D tNoise; uniform sampler2D tRock; varying vec3 vRock, vAt, vUp;
  struct Ground { vec3 color, bump; float rough, open; };
  // 岩肌の画像を、3つの方向から貼り、面の向きに合わせて混ぜる。xyzは傾き、wは溝の深さ。heightは高さ
  vec4 rockAt(vec3 p, vec3 w, out float height) {
    vec4 x = texture(tRock, p.zy), y = texture(tRock, p.xz), z = texture(tRock, p.xy);
    height = dot(vec3(x.a, y.a, z.a), w);
    return vec4(vec3(0.0, x.y, x.x) * w.x + vec3(y.x, 0.0, y.y) * w.y + vec3(z.xy, 0.0) * w.z, dot(vec3(x.z, y.z, z.z), w));
  }
  // その場所の色・凹凸の向き・ざらつき・光の届きやすさ
  Ground groundOf(vec3 p, vec3 up) {
    vec3 w = pow(abs(up), vec3(4.0)); w /= w.x + w.y + w.z;
    vec4 big = texture(tNoise, p * 0.019), mid = texture(tNoise, p * vec3(0.09, 0.17, 0.09) + big.r * 0.2), fine = texture(tNoise, p.zxy * 0.41);
    float streak = texture(tNoise, vec3(p.x * 0.23, p.y * 0.021, p.z * 0.23)).a;    // 上から下へ流れた水のしみ
    // 岩肌は、大きさの違う2枚を重ねて、くり返しを目立たなくする
    float high, low;
    vec4 small = rockAt(p / ROCK_TILE, w, high), large = rockAt((p.zxy + 1.7) / (ROCK_TILE * 4.3), w.zxy, low);
    vec3 slope = small.xyz + large.yzx * 0.9; float groove = clamp(small.w + large.w * 0.7, 0.0, 1.0);

    // 岩：明るい花こう岩。割れ目としみは暗い
    vec3 stone = mix(vec3(0.16, 0.135, 0.112), vec3(0.37, 0.325, 0.27), clamp(mid.a * 0.5 + high * 1.1 + low * 0.7 - 0.35, 0.0, 1.0));
    stone *= (0.66 + 0.5 * smoothstep(0.3, 0.62, streak)) * (0.8 + 0.4 * fine.a);
    // 海に近い岩は、波しぶきの届き方で色が分かれる：水際は黒く、その上にだいだい色の地衣類が付く
    float tide = p.y + (big.a - 0.5) * 3.0 + (mid.r - 0.5) * 1.6;
    float lichen = smoothstep(0.52, 0.66, fine.g * 0.55 + mid.g * 0.5 + (high - 0.3) * 0.25) * smoothstep(1.4, 2.4, tide) * (1.0 - smoothstep(4.0, 6.5, tide));
    stone = mix(stone, vec3(0.40, 0.19, 0.035) * (0.7 + 0.6 * fine.a), lichen * 0.6);
    float dark = 1.0 - smoothstep(0.7, 2.0, tide);
    stone = mix(stone, vec3(0.022, 0.024, 0.021), dark * 0.86);
    stone *= (1.0 - 0.6 * vRock.y) * (1.0 - 0.45 * groove);

    // 土と草：場所ごとに、緑と枯れ草の割合が変わる。小道は土が出ている
    vec3 turf = mix(vec3(0.055, 0.062, 0.018), vec3(0.135, 0.108, 0.042), smoothstep(0.3, 0.65, big.a * 0.6 + mid.a * 0.4)) * (0.55 + 0.9 * fine.a);
    turf = mix(turf, vec3(0.21, 0.165, 0.112) * (0.7 + 0.7 * high), vRock.z);

    float bare = max(smoothstep(0.4, 0.6, vRock.x + (high - 0.32) * 0.9), 1.0 - smoothstep(2.4, 3.6, tide));   // 波をかぶる高さには、草が生えない
    float wet = 1.0 - smoothstep(0.3, 1.5, tide);                                   // 波をかぶった所は、濡れて光る
    vec3 bump = mix(-slope * 0.35 + (fine.arg - 0.5) * 0.8, -slope * mix(1.0, 0.6, wet), bare);
    bump -= up * dot(bump, up);
    return Ground(mix(turf, stone, bare), bump, mix(mix(0.95, 0.8, bare), 0.3, wet), 1.0 - bare * clamp(0.6 * vRock.y + 0.55 * groove, 0.0, 0.85));
  }
`;

/** 標準の材質に、地面の計算を差し込む。照明・影・まわりの光は、Three.jsの計算をそのまま使う */
function groundMaterial(noise: THREE.IUniform, rock: THREE.Texture) {
  const material = new THREE.MeshStandardMaterial();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { tNoise: noise, tRock: { value: rock } });
    shader.vertexShader = `attribute vec3 rock; varying vec3 vRock, vAt, vUp;\n${shader.vertexShader}`
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n vRock = rock; vAt = position; vUp = normal;");
    shader.fragmentShader = `${GROUND_GLSL}${shader.fragmentShader}`
      .replace("#include <map_fragment>", "Ground ground = groundOf(vAt, normalize(vUp)); diffuseColor.rgb = ground.color;")
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = ground.rough;")
      .replace("#include <normal_fragment_maps>", "normal = normalize(normal + mat3(viewMatrix) * ground.bump);")
      .replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse *= ground.open; reflectedLight.indirectSpecular *= ground.open;");
  };
  return material;
}

/** 草の1株：根元から広がる、細い葉の束 */
function tuftShape(blades: number) {
  const position: number[] = [], normal: number[] = [], index: number[] = [];
  for (let i = 0; i < blades; i++) {
    const a = i * 2.4, lean = 0.12 + 0.34 * ((i * 0.618) % 1), tall = 0.62 + 0.38 * ((i * 0.37) % 1), wide = 0.028;
    const c = Math.cos(a), s = Math.sin(a), root = 0.05 + 0.09 * ((i * 0.77) % 1), base = position.length / 3;
    [0, 0.5, 1].forEach((t) => {
      const out = root + lean * t * t, half = wide * (1 - t * t * 0.96), y = tall * (t - 0.12 * t * t);
      for (const side of [-1, 1]) {
        position.push(c * out - s * half * side, y, s * out + c * half * side);
        normal.push(c * 0.35, 0.94, s * 0.35);                                      // 葉の面ではなく地面に近い向きにすると、株がまとまって見える
      }
    });
    index.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4, base + 3, base + 5, base + 4);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  shape.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  shape.setIndex(index);
  return shape;
}

/** 風になびき、逆光で透ける草の材質 */
function grassMaterial(time: THREE.IUniform, gust: THREE.IUniform) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTime: time, uGust: gust });
    shader.vertexShader = `uniform float uTime, uGust; varying float vTip;\n${shader.vertexShader}`.replace("#include <begin_vertex>", /* glsl */ `
      #include <begin_vertex>
      vTip = position.y;
      vec2 root = instanceMatrix[3].xz;
      float wave = sin(dot(root, vec2(0.33, 0.21)) - uTime * 1.9) * 0.6 + sin(dot(root, vec2(1.1, -0.8)) - uTime * 4.3) * 0.25 + 0.55;
      transformed.xz += (vec4(0.88, 0.0, 0.48, 0.0) * instanceMatrix).xz / dot(instanceMatrix[1], instanceMatrix[1]) * wave * uGust * position.y * position.y;`);
    shader.fragmentShader = `varying float vTip;\n${shader.fragmentShader}`
      .replace("#include <map_fragment>", "diffuseColor.rgb *= 0.35 + 0.9 * vTip;")     // 根元は、まわりの葉の陰になって暗い
      .replace("#include <aomap_fragment>", /* glsl */ `
        #if NUM_DIR_LIGHTS > 0
          float through = pow(max(dot(-geometryViewDir, directionalLights[0].direction), 0.0), 3.0);
          reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * vec3(1.0, 0.85, 0.35) * through * vTip * 0.28;
        #endif`);
  };
  return material;
}

export default function Island() {
  const gl = useThree((state) => state.gl);
  const { sky, time, wind, modest } = useWorld();

  const made = useMemo(() => {
    const terrain = buildTerrain(modest), spots = grassSpots(terrain, modest ? 5000 : 16000), gust = { value: 0 };
    const tuft = tuftShape(modest ? 5 : 8), grass = new THREE.InstancedMesh(tuft, grassMaterial(time, gust), spots.length / 4);
    const at = new THREE.Object3D(), color = new THREE.Color();
    for (let i = 0; i < grass.count; i++) {
      const [x, y, z, r] = spots.subarray(i * 4, i * 4 + 4), size = 0.38 + 0.5 * ((r * 7) % 1);
      at.position.set(x, y - 0.04, z);
      at.rotation.y = r * 40;
      at.scale.set(size * 1.5, size, size * 1.5);
      at.updateMatrix();
      grass.setMatrixAt(i, at.matrix);
      grass.setColorAt(i, color.setRGB(0.1 + 0.16 * ((r * 13) % 1), 0.135 + 0.09 * ((r * 5) % 1), 0.035 + 0.02 * r));
    }
    grass.castShadow = grass.receiveShadow = true;
    const rock = rockTarget(modest ? 512 : 1024);
    return { terrain, rock, ground: groundMaterial(sky.uniforms.tNoise, rock.texture), grass, tuft, gust };
  }, [modest, sky, time]);

  useEffect(() => {
    paintRock(gl, made.rock);
    gl.shadowMap.needsUpdate = true;                                                // 影は毎回は描かないので、形が増えたことを伝える
    return () => {
      gl.shadowMap.needsUpdate = true;
      [made.terrain, made.rock, made.ground, made.tuft, made.grass.material as THREE.Material, made.grass].forEach((item) => item.dispose());
    };
  }, [gl, made]);
  useFrame(() => { made.gust.value = 0.05 + wind * 0.022; });

  return (
    <>
      <mesh geometry={made.terrain} material={made.ground} castShadow receiveShadow />
      <primitive object={made.grass} />
    </>
  );
}
