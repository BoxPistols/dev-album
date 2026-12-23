// ReactとThree.jsの分担・性能のページで、ページの中に直接描く港の模型。
// 水深の式は、ほかのページのデモ（features/threejs/harbor/data.js）と同じ。
// あちらはiframeの中でグローバルのTHREEを使い、こちらはnpmのthreeとaddonsを使う
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const SIZE = 10;                 // 3D上の一辺の長さ。10 = 1000mとみなす
const M_PER_UNIT = 100;          // 3Dの1単位 = 100m
const MODEL_DEPTH = 28;          // 模型に入れる深さ（m）
const LAND_Y = 0.3;              // 岸壁の上の高さ
const BASE_EXAG = 6;             // 水の中の土台（below）の寸法を決めたときの、高さの強調
const TUCK = 0.999;              // 陸の下の海底を、切り口の面よりわずかに内側へ寄せる縮尺
const MAX_PIXEL_RATIO = 2;
const REPORT_MS = 500;           // 計測値を知らせる間隔
const LABEL = "架空の港の模型。矢印キーで視点を回し、プラスとマイナスのキーで近づく・離れる";

/** 画面の側で選べる値 */
export interface SeabedOptions {
  /** 格子の目の数（一辺） */
  resolution: number;
  /** 高さの強調（倍） */
  exag: number;
  /** 透ける水を載せる */
  water: boolean;
  /** 影の撮り方。offは無し、onceは変わったときに1回、alwaysは毎フレーム */
  shadows: "off" | "once" | "always";
  /** 画素の密度。CSSの1pxを、縦横それぞれ何画素で描くか。deviceは端末に合わせ、2で止める */
  pixelRatio: number | "device";
  /** 形を作り直したときに、古い形を捨てる。falseにすると、捨て忘れた状態を再現できる */
  releaseOld: boolean;
  /** 自動で回し、水面を動かす */
  moving: boolean;
}

/** 0.5秒ごとの計測値 */
export interface SeabedStats {
  /** 測ったときの設定 */
  options: SeabedOptions;
  fps: number;
  /** render()にかかった時間の平均（ms） */
  frameMs: number;
  /** 1フレームあたり、影を何回撮ったか */
  shadowShots: number;
  calls: number;
  triangles: number;
  geometries: number;
  textures: number;
  width: number;
  height: number;
}

export interface SeabedEvents {
  onStats: (stats: SeabedStats) => void;
  /** WebGLのコンテキストが失われたとき（true）と、戻ったとき（false）に呼ぶ */
  onLost: (lost: boolean) => void;
}

/** 最初のupdateが呼ばれるまでの値。目の数を0にして、何が渡されても違いが出るようにしておく */
const NOTHING: SeabedOptions = {
  resolution: 0, exag: 1, water: false, shadows: "off",
  pixelRatio: 1, releaseOld: true, moving: false,
};
const newMeter = () => ({ since: 0, frames: 0, busy: 0, shots: 0 });

/**
 * 3Dの側の持ち物（レンダラー・シーン・カメラ・描画ループ）をまとめたクラス。
 * Reactからは「作る（constructor）・値を渡す（update）・捨てる（dispose）」の3つだけを呼ぶ
 */
export class SeabedScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly controls: OrbitControls;
  private readonly model: Model;
  private readonly observers: { disconnect: () => void }[];
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
  private readonly sun = createSun();
  private readonly listeners = new AbortController();
  private room: THREE.WebGLRenderTarget | null = null;
  private options = NOTHING;
  private resized = false;
  private density = 0;                           // 前に大きさを合わせたときの、端末の画素の密度
  private depth = new Float32Array(0);
  private fitted = 0;
  private last = 0;
  private meter = newMeter();

  /** 枠（holder）の中に自分のcanvasを作り、描く準備をする。形と見た目は、最初のupdateで入る */
  constructor(holder: HTMLElement, private readonly events: SeabedEvents) {
    // WebGLが使えない環境では、この行で例外になる。ほかの物を作る前に確かめる
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.shadowMap.enabled = true;
    const canvas = this.renderer.domElement;
    this.camera.position.setFromSphericalCoords(18, 1, 3.75);
    this.controls = new OrbitControls(this.camera, canvas);
    this.model = createModel();
    this.scene.background = new THREE.Color(0xe2e8ea);
    this.scene.add(this.sun, ...Object.values(this.model));
    this.lightRoom();
    this.listen(canvas);
    holder.append(canvas);

    // setSizeは描いた絵を消す。ここでは印だけ付けて、次に描く直前に合わせる
    const size = new ResizeObserver(() => { this.resized = true; });
    size.observe(canvas);
    // 画面の外にある間は、描画ループを止める
    const seen = new IntersectionObserver((entries) => {
      const visible = entries[entries.length - 1].isIntersecting;
      this.restartClock();
      this.renderer.setAnimationLoop(visible ? this.frame : null);
    });
    seen.observe(canvas);
    this.observers = [size, seen];
  }

  /** 設定を受け取る。形が変わる値のときだけ形を作り直し、ほかは値を差し替える */
  update(next: SeabedOptions): "none" | "value" | "shape" {
    const names = Object.keys(next) as (keyof SeabedOptions)[];
    const changed = names.filter((name) => next[name] !== this.options[name]);
    if (changed.length === 0) return "none";
    this.options = next;
    if (changed.includes("resolution")) this.depth = sampleDepth(next.resolution);
    const reshape = changed.includes("resolution") || changed.includes("exag");
    if (reshape) this.buildShapes();
    if (changed.includes("pixelRatio")) this.resize();
    this.applyLook();
    return reshape ? "shape" : "value";
  }

  /** 使い終わったら呼ぶ。作った物をすべて片付け、捨て忘れていた形の数を返す */
  dispose() {
    this.renderer.setAnimationLoop(null);                          // 描画ループ
    this.observers.forEach((observer) => observer.disconnect());   // 大きさと見え方の監視
    this.listeners.abort();                                        // イベント
    this.controls.dispose();
    this.scene.traverse(disposeObject);                            // 形・材質・画像
    this.sun.dispose();                                            // 影の画像
    this.room?.dispose();                                          // 環境光の画像
    const forgotten = this.renderer.info.memory.geometries;
    this.renderer.dispose();                                       // レンダラーが内部で持つ物
    this.renderer.forceContextLoss();                              // WebGLのコンテキスト
    this.renderer.domElement.remove();
    return forgotten;
  }

  /** 海底・切り口・水の形を、いまの設定で作り直す */
  private buildShapes() {
    const { exag, releaseOld } = this.options;
    const { seabed, cut, water, below, stand } = this.model;
    const swap = (mesh: THREE.Mesh, shape: THREE.BufferGeometry) => {
      if (releaseOld) mesh.geometry.dispose();   // 呼ばないと、古い形がGPUに残り続ける
      mesh.geometry = shape;
    };
    swap(seabed, seabedShape(this.depth, exag));
    swap(cut, cutShape(this.depth, exag));
    swap(water, waterShape(this.depth, exag));
    water.material.thickness = (MODEL_DEPTH * exag) / M_PER_UNIT;
    below.scale.y = exag / BASE_EXAG;
    stand.position.y = baseOf(exag);
    this.fitView();
  }

  /** 形を作り直さずに済む値を反映する */
  private applyLook() {
    this.model.water.visible = this.options.water;
    this.controls.autoRotate = this.options.moving;
    this.setShadows();
    this.meter = newMeter();                     // 前の設定の計測値を混ぜない
  }

  /** 影を撮る回数を決める。動かない物の影は、何かが変わったときに1回撮れば済む */
  private setShadows() {
    const { shadows } = this.options;
    const { shadowMap } = this.renderer;
    this.sun.castShadow = shadows !== "off";
    shadowMap.autoUpdate = shadows === "always";
    shadowMap.needsUpdate = true;                // 次の描画で1回だけ撮る
  }

  /** 環境光。部屋を1回だけ撮り、どの向きからどれだけの光が来るかを画像にする */
  private lightRoom() {
    const room = new RoomEnvironment();
    const generator = new THREE.PMREMGenerator(this.renderer);
    this.room = generator.fromScene(room, 0.04);
    this.scene.environment = this.room.texture;
    this.scene.environmentIntensity = 0.5;
    generator.dispose();
    room.dispose();
  }

  /** 3Dの操作を、ページの操作とぶつからないように受ける */
  private listen(canvas: HTMLCanvasElement) {
    const { controls } = this;
    const { signal } = this.listeners;           // abort()すると、下の登録がまとめて外れる
    Object.assign(canvas.style, { display: "block", width: "100%", height: "100%" });
    canvas.style.touchAction = "pan-y pinch-zoom";                 // 縦に払うと、ページが動く
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", LABEL);
    controls.enablePan = false;
    controls.enableZoom = false;                 // ホイールは、押すまでページの移動に使う
    controls.enableDamping = true;               // 手を離した後も、なめらかに止まるまで回す
    controls.autoRotateSpeed = 0.8;              // 75秒で1周
    controls.minPolarAngle = 0.15;
    controls.maxPolarAngle = 1.5;
    canvas.addEventListener("pointerdown", () => { controls.enableZoom = true; }, { signal });
    canvas.addEventListener("pointerleave", () => { controls.enableZoom = false; }, { signal });
    canvas.addEventListener("keydown", (event) => {
      const act = KEYS[event.key];
      if (!act || event.ctrlKey || event.metaKey || event.altKey) return;
      act(controls);
      event.preventDefault();
    }, { signal });
    document.addEventListener("visibilitychange", () => this.restartClock(), { signal });
    canvas.addEventListener("webglcontextlost", () => this.events.onLost(true), { signal });
    canvas.addEventListener("webglcontextrestored", () => {
      // 形と材質は、次の描画でThree.jsが送り直す。GPUで描いて作った2つの画像は、ここで作り直す
      // （古い画像は、コンテキストと一緒にGPUから消えているので、捨てる処理は要らない）
      this.lightRoom();
      this.renderer.shadowMap.needsUpdate = true;
      this.events.onLost(false);
    }, { signal });
  }

  private resize() {
    const { clientWidth: width, clientHeight: height } = this.renderer.domElement;
    if (!width || !height) return;
    this.resized = false;
    this.density = window.devicePixelRatio;
    const { pixelRatio } = this.options;
    const device = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio);
    this.renderer.setPixelRatio(pixelRatio === "device" ? device : pixelRatio);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.fitView();
  }

  /** 模型が枠に収まる所へカメラを動かす。見る向きと、近づいた割合は変えない */
  private fitView() {
    const { camera, controls } = this;
    const eye = camera.position.clone().sub(controls.target);
    const near = this.fitted ? eye.length() / this.fitted : 1;
    const { middle, distance } = fitCamera(camera, eye, baseOf(this.options.exag));
    this.fitted = distance;
    controls.minDistance = distance * 0.2;
    controls.maxDistance = distance * 1.6;
    controls.target.set(0, middle, 0);
    camera.position.copy(eye.setLength(distance * near)).add(controls.target);
  }

  /** 描画が止まっていた間の時間を、動きと計測に混ぜない */
  private restartClock() {
    this.last = 0;
    this.meter = newMeter();
  }

  private readonly frame = (time: number) => {
    // 端末の密度は、ページを拡大したときや、別の画面へ移したときにも変わる
    if (this.resized || this.density !== window.devicePixelRatio) this.resize();
    const { shadowMap } = this.renderer;
    const seconds = this.last ? Math.min(0.1, (time - this.last) / 1000) : 0;
    this.last = time;
    this.controls.update(seconds);
    const ripple = this.model.water.material.normalMap;
    if (this.options.moving) ripple?.offset.addScalar(seconds * 0.012);
    const shot = this.sun.castShadow && (shadowMap.autoUpdate || shadowMap.needsUpdate);
    const begin = performance.now();
    this.renderer.render(this.scene, this.camera);
    this.measure(time, performance.now() - begin, shot);
  };

  private measure(time: number, busy: number, shot: boolean) {
    const { meter } = this;
    // 設定を変えた直後の1フレームは、形を送る時間や影の撮り直しが混ざるので数えない
    if (!meter.since) { meter.since = time; return; }
    meter.frames++;
    meter.busy += busy;
    meter.shots += Number(shot);
    const elapsed = time - meter.since;
    if (elapsed < REPORT_MS) return;
    const { render, memory } = this.renderer.info;
    const { width, height } = this.renderer.domElement;
    this.events.onStats({
      options: this.options,
      fps: Math.round((meter.frames * 1000) / elapsed),
      frameMs: meter.busy / meter.frames,
      shadowShots: meter.shots / meter.frames,
      calls: render.calls, triangles: render.triangles,
      geometries: memory.geometries, textures: memory.textures,
      width, height,
    });
    this.meter = { ...newMeter(), since: time };
  }
}

/** 復帰の処理を試すために、わざとコンテキストを失わせ、2秒後に戻す */
export function simulateContextLoss(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2");        // いま描画に使っているコンテキストが返る
  if (!gl || gl.isContextLost()) return;
  const tester = gl.getExtension("WEBGL_lose_context");
  tester?.loseContext();
  window.setTimeout(() => tester?.restoreContext(), 2000);
}

/** 物が持つ形・材質・材質の画像を捨てる */
function disposeObject(object: THREE.Object3D) {
  // Meshのほかに、点（Points）・線（Line）・板（Sprite）も、形と材質を持つ
  const { geometry, material: materials } = object as Partial<THREE.Mesh>;
  if (!geometry || !materials) return;
  geometry.dispose();
  for (const material of [materials].flat()) {
    for (const value of Object.values(material)) {
      if (value instanceof THREE.Texture) value.dispose();
    }
    material.dispose();
  }
  if (object instanceof THREE.InstancedMesh) object.dispose();     // 並べた位置と色
}

const KEYS: Record<string, (controls: OrbitControls) => void> = {
  ArrowLeft: (controls) => controls.rotateLeft(0.08),
  ArrowRight: (controls) => controls.rotateLeft(-0.08),
  ArrowUp: (controls) => controls.rotateUp(0.05),
  ArrowDown: (controls) => controls.rotateUp(-0.05),
  "+": (controls) => controls.dollyIn(0.9),
  ";": (controls) => controls.dollyIn(0.9),      // 日本語配列の＋のキー（Shiftなし）
  "-": (controls) => controls.dollyOut(0.9),
};

/**
 * 模型が枠に収まる、注視点の高さとカメラの距離。eyeは注視点からカメラへの向き。
 * 模型の四隅が通る円柱（高さはbottomからtopまで）の、上の縁・下の縁・左右の縁が
 * 枠の端に来る条件を解いた式なので、どこまで回しても枠からはみ出さない
 */
function fitCamera(camera: THREE.PerspectiveCamera, eye: THREE.Vector3, bottom: number) {
  const top = 1, share = 0.93;                   // 丘の高さと、枠のうち模型に使う割合
  const tall = Math.tan((camera.fov * Math.PI) / 360) * share;
  const wide = tall * camera.aspect, radius = SIZE / Math.SQRT2;
  const rise = eye.y / eye.length(), run = Math.hypot(eye.x, eye.z) / eye.length();
  const over = run / tall + rise, under = run / tall - rise;
  const far = radius * Math.abs(rise / tall - run), near = radius * (rise / tall + run);
  const lowest = under > 0 ? bottom : top;       // 真上に近い向きでは、手前の縁も上の面になる
  const middle = (far - near + top * over + lowest * under) / (over + under);
  const side = rise * (top - middle) + radius * Math.hypot(run, 1 / wide);
  return { middle, distance: Math.max(far + (top - middle) * over, side) };
}

// ---- 架空の港の水深（m）。x：東向き0〜1、z：南向き0〜1。陸はNaN ----
function hash(x: number, y: number) {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}
function smooth(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** 細かさを変えながら4回重ねる。shapeで、1回分の形を変えられる */
function layered(x: number, y: number, step: number, shape: (v: number) => number) {
  let sum = 0, amount = 0.5, scale = 1;
  for (let i = 0; i < 4; i++) {
    sum += amount * shape(smooth(x * scale, y * scale));
    scale *= step;
    amount *= 0.5;
  }
  return sum;
}
/** なだらかな起伏 */
const fbm = (x: number, y: number) => layered(x, y, 2, (v) => v);
/** とがった起伏。岩場に使う */
const ridge = (x: number, y: number) => layered(x, y, 2.1, (v) => 1 - Math.abs(v * 2 - 1));
/** 岸の位置（南北の割合） */
const shoreAt = (x: number) => 0.8 + 0.05 * Math.sin(x * 6.5);

function depthAt(x: number, z: number) {
  const shore = shoreAt(x);
  const inHarbor = x > 0.34 && x < 0.52 && z > 0.7 && z < 0.88;
  if (inHarbor) return 4.5 + (fbm(x * 9, z * 9) - 0.5);
  if (z > shore) return NaN;
  const off = shore - z;
  let d = 1 + 26 * Math.min(1, off / 0.8) + (fbm(x * 5, z * 5) - 0.5) * 5;
  const east = x - 0.76, south = z - 0.33;                         // 岩礁の中心からの差
  const reef = Math.exp(-(east * east + south * south) / 0.006);
  d -= reef * (4 + 7 * ridge(x * 14, z * 14));
  const rocky = Math.max(0, fbm(x * 3 + 7, z * 3 + 2) - 0.52) * 6;
  d -= rocky * ridge(x * 22, z * 22) * Math.min(1, off * 5);       // 岩場
  const sand = 1 - Math.min(1, rocky * 2);                         // 岩場でない所の、砂の波
  d += Math.sin((z * 1.2 + x * 0.35 + fbm(x * 4, z * 4) * 0.3) * 150) * 0.16 * sand;
  const dredged = Math.abs(x - 0.43) < 0.03 && z > 0.48 && z < 0.74;
  if (dredged) d = Math.max(d, 6.5 + fbm(x * 30, z * 30) * 0.4);   // 船のために掘った航路
  return Math.max(0.5, d);
}

/** n×nの格子の目ごとの水深。行ごとに並べた1列の配列になる */
function sampleDepth(n: number) {
  const values = new Float32Array(n * n);
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
    values[iz * n + ix] = depthAt(ix / (n - 1), iz / (n - 1));
  }
  return values;
}

// ---- 水深のデータから、海底・切り口・水の形を作る ----
const STOPS = ["#f2e2b0", "#9fdccb", "#45b0cc", "#2577b3", "#1b4a86", "#162f5c"]
  .map((hex) => new THREE.Color(hex));
const LAND = new THREE.Color("#cfcfcc");
const MAX_DEPTH = 26;

/** 格子の目の番号から、3Dの位置へ */
const across = (i: number, n: number) => (i / (n - 1) - 0.5) * SIZE;
/** 水深から、3Dの高さへ。陸は水面のすぐ下に沈めておき、陸の形を上にかぶせる */
const heightOf = (depth: number, exag: number) =>
  Number.isNaN(depth) ? -0.04 : (-depth * exag) / M_PER_UNIT;
/** 模型の底の高さ */
const baseOf = (exag: number) => (-MODEL_DEPTH * exag) / M_PER_UNIT - 0.3;

function colorOf(depth: number, out: THREE.Color) {
  if (Number.isNaN(depth)) return out.copy(LAND);
  const t = Math.min(1, depth / MAX_DEPTH) * (STOPS.length - 1);
  const k = Math.min(STOPS.length - 2, Math.floor(t));
  return out.copy(STOPS[k]).lerp(STOPS[k + 1], t - k);             // 隣り合う2色の間を補間
}

interface Arrays {
  position: ArrayLike<number>;
  /** 三角形を作る、頂点の番号の並び */
  index: ArrayLike<number>;
  color?: ArrayLike<number>;
}
function shapeOf({ position, index, color }: Arrays) {
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  if (color) shape.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  shape.setIndex(new THREE.Uint32BufferAttribute(index, 1));
  shape.computeVertexNormals();
  return shape;
}

function seabedShape(depth: Float32Array, exag: number) {
  const n = Math.sqrt(depth.length), tint = new THREE.Color();
  const position = new Float32Array(n * n * 3), color = new Float32Array(n * n * 3);
  depth.forEach((d, i) => {
    const fit = Number.isNaN(d) ? TUCK : 1;
    const x = across(i % n, n) * fit, z = across(Math.floor(i / n), n) * fit;
    position.set([x, heightOf(d, exag), z], i * 3);
    colorOf(d, tint).toArray(color, i * 3);
  });
  const index = new Uint32Array((n - 1) ** 2 * 6);
  for (let iz = 0, at = 0; iz < n - 1; iz++) for (let ix = 0; ix < n - 1; ix++, at += 6) {
    const a = iz * n + ix;
    index.set([a, a + n, a + 1, a + 1, a + n, a + n + 1], at);     // 1マスを2つの三角形に
  }
  return shapeOf({ position, index, color });
}

/** 縦の面の、1か所ぶんの上端と下端 */
type Post = [x: number, top: number, z: number, bottom: number];
/** 並んだ点に沿って、上端から下端までを縦の面で埋める。複数の線を1つの形にまとめる */
function wallArrays(lines: Post[][]) {
  const position: number[] = [], index: number[] = [];
  for (const line of lines) line.forEach(([x, top, z, bottom], i) => {
    const at = position.length / 3;
    position.push(x, top, z, x, bottom, z);
    if (i > 0) index.push(at - 2, at - 1, at, at, at - 1, at + 1);
  });
  return { position, index };
}
/** 格子の四辺（北・西・南・東）に沿った点。上端と下端は、その場所の水深から決める */
function edgeLines(depth: Float32Array, ends: (d: number) => [top: number, bottom: number]) {
  const n = Math.sqrt(depth.length), last = n - 1;
  const cells = [
    (k: number) => [last - k, 0], (k: number) => [0, k],
    (k: number) => [k, last], (k: number) => [last, last - k],
  ];
  return cells.map((cell) => Array.from({ length: n }, (_, k): Post => {
    const [ix, iz] = cell(k), [top, bottom] = ends(depth[iz * n + ix]);
    return [across(ix, n), top, across(iz, n), bottom];
  }));
}
/** 模型の切り口。海底の線から、模型の底まで */
const cutShape = (depth: Float32Array, exag: number) =>
  shapeOf(wallArrays(edgeLines(depth, (d) => [heightOf(d, exag), baseOf(exag)])));

/** 水のかたまり。水の切り口と、水面の板を、1つの形にする */
function waterShape(depth: Float32Array, exag: number) {
  const lines = edgeLines(depth, (d) => [0, Number.isNaN(d) ? 0 : heightOf(d, exag)]);
  const { position, index } = wallArrays(lines), at = position.length / 3, h = SIZE / 2;
  position.push(-h, 0, -h, -h, 0, h, h, 0, -h, h, 0, h);
  index.push(at, at + 1, at + 2, at + 2, at + 1, at + 3);
  const shape = shapeOf({ position, index });
  // 画像を貼る位置。厚み（uv）は真上から見た位置を使い、さざ波（uv1）は水面の4点だけに貼る
  const spots = Array.from({ length: at + 4 }, (_, i) =>
    [position[i * 3] / SIZE + 0.5, position[i * 3 + 2] / SIZE + 0.5]);
  const ripples = spots.map((spot, i) => (i < at ? [0, 0] : spot));
  shape.setAttribute("uv", new THREE.Float32BufferAttribute(spots.flat(), 2));
  shape.setAttribute("uv1", new THREE.Float32BufferAttribute(ripples.flat(), 2));
  return shape;
}

// ---- 模型の部品。海底・切り口・水の形はbuildShapesで入れるので、ここでは材質を決める ----
type Model = ReturnType<typeof createModel>;
function createModel() {
  const layers = strata(), empty = () => new THREE.BufferGeometry();
  const painted = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const seabed = new THREE.Mesh(empty(), painted), cut = new THREE.Mesh(empty(), layers);
  const water = new THREE.Mesh(empty(), new THREE.MeshPhysicalMaterial({
    transmission: 1, ior: 1.33, roughness: 0.05,
    specularIntensity: 0.12,                     // 太陽の照り返しで、港や海底が隠れない強さ
    thicknessMap: thicknessTexture(),
    attenuationColor: 0x3aa6b8, attenuationDistance: 1.5,          // 1.5進むと、この色になる
    normalMap: rippleTexture(), normalScale: new THREE.Vector2(0.06, 0.06),
  }));
  castAndReceive(seabed, cut);
  return { seabed, cut, water, ...createLand(layers), stand: createStand() };
}
function castAndReceive(...meshes: THREE.Mesh[]) {
  for (const mesh of meshes) mesh.castShadow = mesh.receiveShadow = true;
}

/** 切り口の材質。Three.jsの材質に、高さごとに色の違う層を塗る処理を足す */
function strata() {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    const declare = "#include <common>\nvarying vec3 vAt;";
    shader.vertexShader = shader.vertexShader.replace("#include <common>", declare)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", declare)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float layer = vAt.y * 9.0 + sin(vAt.x * 1.3 + vAt.z * 1.7) * 0.5;
        layer += sin(vAt.x * 3.1 - vAt.z * 2.3) * 0.2;
        float band = fract(sin(floor(layer) * 91.7) * 437.5);      // 層ごとに違う値
        diffuseColor.rgb = mix(vec3(0.33, 0.27, 0.21), vec3(0.56, 0.49, 0.39), band);
        diffuseColor.rgb *= 0.88 + 0.12 * smoothstep(0.0, 0.12, fract(layer));`);
  };
  return material;
}

function textureOf(data: Uint8Array<ArrayBuffer>, n: number) {
  const texture = new THREE.DataTexture(data, n, n);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
/** 水の厚み。計測データの水深を、0〜255に直して画像にする */
function thicknessTexture() {
  const n = 128, data = new Uint8Array(n * n * 4);
  sampleDepth(n).forEach((d, i) => {
    data.fill(Number.isNaN(d) ? 0 : Math.min(255, (255 * d) / MODEL_DEPTH), i * 4, i * 4 + 4);
  });
  return textureOf(data, n);
}
/** さざ波の傾き。端と端がつながるように、画像の幅に整数回入る波だけを足す */
function rippleTexture() {
  const n = 256, data = new Uint8Array(n * n * 4), turn = Math.PI * 2;
  const waves = Array.from({ length: 24 }, (_, i) => {
    const angle = 0.6 + (hash(i, 3) - 0.5) * 2.4, times = 2 + hash(i, 7) * 15;
    const kx = Math.round(Math.cos(angle) * times), ky = Math.round(Math.sin(angle) * times);
    const slope = 0.5 / times ** 0.7 / Math.hypot(kx, ky);         // 細かい波ほど弱くする
    return { kx, ky, slope, phase: hash(i, 11) * turn };
  });
  for (let i = 0; i < n * n; i++) {
    const u = ((i % n) / n) * turn, v = (Math.floor(i / n) / n) * turn;
    let x = 128, y = 128;
    for (const { kx, ky, phase, slope } of waves) {
      const amount = Math.cos(kx * u + ky * v + phase) * slope * 90;
      x += amount * kx;
      y += amount * ky;
    }
    data.set([x, y, 255, 255], i * 4);
  }
  const texture = textureOf(data, n);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.setScalar(5);
  texture.channel = 1;                                             // uv1を使う
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  return texture;
}

// ---- 光と台 ----
function createSun() {
  const sun = new THREE.DirectionalLight(0xfff0da, 2.5), { shadow } = sun;
  sun.position.set(-7, 6, 3);
  shadow.mapSize.set(2048, 2048);
  Object.assign(shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 26 });
  shadow.bias = -0.0004;
  shadow.normalBias = 0.02;
  shadow.radius = 3;
  return sun;
}
/** 影だけを受ける透明な床と、模型の真下の、にじんだ暗がり */
function createStand() {
  const flat = (size: number) => new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(flat(60), new THREE.ShadowMaterial({ opacity: 0.22 }));
  floor.receiveShadow = true;
  const canvas = document.createElement("canvas"), pen = canvas.getContext("2d");
  canvas.width = canvas.height = 256;
  if (pen) {                                     // 黒い地に、にじんだ白い四角。白い所が暗がり
    pen.fillRect(0, 0, 256, 256);
    pen.shadowColor = "#ffffff";
    pen.shadowBlur = 34;
    pen.shadowOffsetX = 1000;
    pen.fillRect(58 - 1000, 58, 140, 140);       // 四角は枠の外に描き、影だけを枠の中に落とす
  }
  const shade = new THREE.MeshBasicMaterial({
    color: 0x4f6673, opacity: 0.75, transparent: true, depthWrite: false,
    alphaMap: new THREE.CanvasTexture(canvas),
  });
  const contact = new THREE.Mesh(flat(18), shade);
  contact.position.y = 0.005;
  return new THREE.Group().add(floor, contact);
}

// ---- 陸と港：計測データではない、模型の飾り。どこが岸かが分かるように置く ----
type Spot = [x: number, z: number];
/** 0〜1の位置から、3Dの位置へ */
const place = (x: number, z: number, y = 0) =>
  new THREE.Vector3((x - 0.5) * SIZE, y, (z - 0.5) * SIZE);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** 南の端へ向かって丘になる */
const hillAt = (z: number) => clamp01((z - 0.91) / 0.09);
const groundAt = (x: number, z: number) =>
  LAND_Y + hillAt(z) ** 1.6 * (0.3 + 0.7 * fbm(x * 7 + 3, z * 7));

/** 岸の線。港の入り江では、線が奥（南）へ下がる */
function coastLine() {
  return Array.from({ length: 101 }, (_, i) => i / 100).flatMap((x): Spot[] => {
    const shore: Spot = [x, shoreAt(x)], inlet: Spot = [x, 0.88];
    if (x === 0.34) return [shore, inlet];
    if (x === 0.52) return [inlet, shore];
    return [x > 0.34 && x < 0.52 ? inlet : shore];
  });
}
/** 地面。岸の線から南の端までを、格子で埋める */
function groundShape(coast: Spot[]) {
  const rows = 14, position: number[] = [], index: number[] = [], color: number[] = [];
  const stone = new THREE.Color("#b4b0a6"), grass = new THREE.Color("#5f7f49");
  const field = new THREE.Color("#98a06a"), tint = new THREE.Color();
  coast.forEach(([x, edge], i) => {
    const paved = Math.exp(-(((x - 0.43) / 0.14) ** 4));           // 港の近くは舗装
    for (let row = 0; row <= rows; row++) {
      const z = edge + ((1 - edge) * row) / rows;
      const green = clamp01((z - edge - 0.055) * 30) * clamp01(1 - paved + hillAt(z) * 3);
      tint.copy(grass).lerp(field, smooth(x * 34 + 5, z * 50));
      tint.lerp(stone, 1 - green * (0.55 + 0.45 * smooth(x * 26, z * 26)));
      position.push(...place(x, z, groundAt(x, z)));
      color.push(tint.r, tint.g, tint.b);
      const at = i * (rows + 1) + row, left = at - rows - 1;       // leftは、1つ西の列の同じ行
      if (i > 0 && row > 0) index.push(left - 1, left, at - 1, at - 1, left, at);
    }
  });
  return shapeOf({ position, index, color });
}

type Size = [wide: number, high: number, long: number];
interface Copy {
  at: THREE.Vector3;
  /** 上から見た向き（ラジアン） */
  turn?: number;
  size?: Size;
  color?: string;
}
/** 同じ形をたくさん置く。InstancedMeshにすると、いくつ置いても描画の命令は1回で済む */
function many(shape: THREE.BufferGeometry, material: THREE.Material, copies: Copy[]) {
  const mesh = new THREE.InstancedMesh(shape, material, copies.length);
  const slot = new THREE.Object3D(), tint = new THREE.Color();
  copies.forEach(({ at, turn = 0, size = [1, 1, 1], color = "#ffffff" }, i) => {
    slot.position.copy(at);
    slot.rotation.y = turn;
    slot.scale.set(...size);
    slot.updateMatrix();
    mesh.setMatrixAt(i, slot.matrix);
    mesh.setColorAt(i, tint.set(color));
  });
  castAndReceive(mesh);
  return mesh;
}

/**
 * 水の上に出ている物の材質。水の屈折は「先に描いた不透明な物の画像」をずらして作るので、
 * 水の上の物がその画像に入ると、水面に二重に写る。透明な物の印（transparent）を付けると、
 * 水より後に描かれて、画像に入らない
 */
const above = (options: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ roughness: 0.85, transparent: true, ...options });
const points = (list: [number, number][]) => list.map(([x, y]) => new THREE.Vector2(x, y));
const box = (...size: Size) => new THREE.BoxGeometry(...size);

/** 陸・港・町。belowは水の中にある部分で、高さの強調に合わせて縦に伸ばす */
function createLand(layers: THREE.Material) {
  const stone = { color: 0xb4b0a6, roughness: 0.95, side: THREE.DoubleSide };
  const coast = coastLine(), steps = Array.from({ length: 41 }, (_, k) => k / 40);
  const west = shoreAt(0), east = shoreAt(1);
  // 線の上端は地面の高さ。水の中の部分では、上端を水面（0）にする
  const wall = (line: Spot[], bottom: number, top = groundAt) => line.map(([x, z]): Post => {
    const at = place(x, z, top(x, z));
    return [at.x, at.y, at.z, bottom];
  });
  const ground = above({ vertexColors: true, roughness: 0.95 });
  const land = [
    new THREE.Mesh(groundShape(coast), ground),
    new THREE.Mesh(shapeOf(wallArrays([wall(coast, 0)])), above(stone)),               // 岸壁
    new THREE.Mesh(shapeOf(wallArrays([                    // 模型の端は、切り口の色で閉じる
      wall(steps.map((k) => [0, west + (1 - west) * k]), -0.05),
      wall(coast.map(([x]) => [x, 1]), -0.05),
      wall(steps.map((k) => [1, 1 + (east - 1) * k]), -0.05),
    ])), layers),
  ];
  const footing = new THREE.Mesh(
    shapeOf(wallArrays([wall(coast, -0.8, () => 0)])), new THREE.MeshStandardMaterial(stone),
  );
  castAndReceive(...land, footing);

  // 防波堤：曲がり角をつないだ線に沿って、箱を並べる。箱は原点から奥へ伸びる形にしておく
  const piers = [
    [[0.305, 0.83], [0.3, 0.71], [0.325, 0.665], [0.388, 0.638]],
    [[0.575, 0.79], [0.58, 0.715], [0.55, 0.675], [0.478, 0.65]],
  ].flatMap((line) => line.slice(1).map(([x, z], i): Copy => {
    const at = place(line[i][0], line[i][1]), to = place(x, z);
    const turn = Math.atan2(to.x - at.x, to.z - at.z);
    return { at, turn, size: [0.2, 1, at.distanceTo(to) + 0.07], color: "#c3bfb5" };
  }));
  const pierTop = box(1, 0.22, 1).translate(0, 0.11, 0.5);
  const pierFoot = box(1, 0.9, 1).translate(0, -0.45, 0.5);

  const tower = new THREE.LatheGeometry(points([                   // 灯台：断面の線を1周させる
    [0.05, 0], [0.03, 0.27], [0.042, 0.27], [0.042, 0.29],
    [0.026, 0.29], [0.026, 0.33], [0, 0.375],
  ]), 20);
  const towers: Copy[] = [
    { at: place(0.385, 0.6395, 0.22), color: "#f2f1ec" },
    { at: place(0.4815, 0.651, 0.22), color: "#c0392b" },
  ];
  // 漁船：上から見た輪郭を、上へ押し出す。岸壁に並べ、沖にも何艘か浮かべる
  const outline = new THREE.Shape(points([[-0.026, -0.1], [0.026, -0.1], [0.032, 0.02]]));
  outline.quadraticCurveTo(0.028, 0.08, 0, 0.115).quadraticCurveTo(-0.028, 0.08, -0.032, 0.02);
  const hull = new THREE.ExtrudeGeometry(outline, { depth: 0.03, bevelEnabled: false });
  const cabin = box(0.036, 0.035, 0.05).translate(0, 0.045, 0.03);
  const boats: Copy[] = [[0.43, 0.6, 0.15], [0.62, 0.42, 2.2], [0.24, 0.35, -2.4]]
    .map(([x, z, turn]) => ({ at: place(x, z), turn }));
  for (let x = 0.357; x < 0.51; x += 0.0185) boats.push({ at: place(x, 0.866) });

  const { walls, roofs, trees } = layOutTown();
  const gable = new THREE.Shape(points([[-0.56, 0], [0.56, 0], [0, 1]]));
  const roof = new THREE.ExtrudeGeometry(gable, { depth: 1.08, bevelEnabled: false });
  return {
    land: new THREE.Group().add(
      ...land,
      many(pierTop, above(), piers),
      many(tower, above({ roughness: 0.5 }), towers),
      many(hull.rotateX(-Math.PI / 2), above({ roughness: 0.4 }), boats),
      many(cabin, above({ roughness: 0.4 }), boats),
      many(box(1, 1, 1).translate(0, 0.5, 0), above(), walls),
      many(roof.translate(0, 0, -0.54), above({ roughness: 0.7 }), roofs),
      many(new THREE.IcosahedronGeometry(1, 1), above({ roughness: 1 }), trees),
    ),
    below: new THREE.Group().add(footing, many(pierFoot, footing.material, piers)),
  };
}

const WALLS = ["#efece4", "#e4ddcf", "#d8d5cd", "#cfd6d8"];
const ROOFS = ["#4c5a66", "#6b7076", "#7d4a3d", "#54625a", "#3f4850"];
const LEAVES = ["#3f5d38", "#4d6b3f", "#5a7746", "#38543a"];
/** 家（壁の箱と、切妻の屋根）と木の、置き場所と色を決める */
function layOutTown() {
  let seed = 11;                                 // 種を固定した乱数。いつ開いても同じ町になる
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const between = (a: number, b: number) => a + (b - a) * rand();
  const pick = (list: string[]) => list[Math.floor(rand() * list.length)];
  const nearPort = (x: number) => x > 0.32 && x < 0.54;
  const walls: Copy[] = [], roofs: Copy[] = [], trees: Copy[] = [];
  const build = (x: number, z: number, turn: number, size: Size, roof = pick(ROOFS)) => {
    const at = place(x, z, groundAt(x, z) - 0.01), [wide, high, long] = size;
    const top = at.clone().setY(at.y + high);
    walls.push({ at, turn, size, color: pick(WALLS) });
    roofs.push({ at: top, turn, size: [wide, wide * 0.42, long], color: roof });
  };
  build(0.43, 0.901, Math.PI / 2, [0.24, 0.15, 1.3], "#6f8896");   // 荷さばき所
  for (const [x, z] of [[0.305, 0.866], [0.305, 0.896], [0.552, 0.858], [0.552, 0.888]]) {
    build(x, z, Math.PI / 2, [0.2, 0.17, 0.42], "#5d7280");        // 倉庫
  }
  for (let i = 0; i < 260; i++) {
    const x = between(0.015, 0.985);
    const z = between(nearPort(x) ? 0.925 : shoreAt(x) + 0.05, 0.985);
    if (hillAt(z) > 0.8 && rand() < 0.6) continue;                 // 丘の上は少なめに
    const turn = Math.cos(x * 6.5) * -0.3 + (rand() < 0.5 ? 0 : Math.PI / 2);
    build(x, z, turn, [between(0.07, 0.1), between(0.05, 0.085), between(0.08, 0.13)]);
  }
  for (let i = 0; i < 900; i++) {
    const x = between(0.01, 0.99), z = between(shoreAt(x) + 0.05, 0.995);
    if (rand() > hillAt(z) + 0.06 || (nearPort(x) && z < 0.93)) continue;
    const wide = between(0.035, 0.07), size: Size = [wide, wide * between(0.9, 1.4), wide];
    trees.push({ at: place(x, z, groundAt(x, z) + wide * 0.6), size, color: pick(LEAVES) });
  }
  return { walls, roofs, trees };
}
