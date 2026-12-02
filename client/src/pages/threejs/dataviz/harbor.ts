// ReactとThree.jsの分担・性能のページで、ページの中に直接描くための小さな3Dの部品。
// プレビュー（iframe）のコード片と同じ内容をTypeScriptで書いたもの
import * as THREE from "three";

/** 架空の港の水深（m）。陸はNaN。n×nの格子を行ごとに並べる */
export function makeHarborDepth(n: number): Float32Array {
  if (n < 2) throw new RangeError(`格子は2以上が必要です（n=${n}）`);
  const hash = (x: number, y: number) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
  const smooth = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x: number, y: number) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 4; i++) { s += a * smooth(x * f, y * f); f *= 2; a *= 0.5; } return s; };
  const out = new Float32Array(n * n);
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
    const x = ix / (n - 1), z = iz / (n - 1), shore = 0.8 + 0.05 * Math.sin(x * 6.5);
    let d: number;
    if (x > 0.34 && x < 0.52 && z > 0.7 && z < 0.88) d = 4.5 + (fbm(x * 9, z * 9) - 0.5);
    else if (z > shore) d = NaN;
    else {
      d = 1 + 26 * Math.min(1, (shore - z) / 0.8) + (fbm(x * 5, z * 5) - 0.5) * 5;
      d -= 8 * Math.exp(-((x - 0.76) ** 2 + (z - 0.33) ** 2) / 0.006);
      d = Math.max(0.5, d);
    }
    out[iz * n + ix] = d;
  }
  return out;
}

const STOPS = ["#f2e2b0", "#9fdccb", "#45b0cc", "#2577b3", "#1b4a86", "#162f5c"].map((h) => new THREE.Color(h));
const LAND = new THREE.Color("#cfcfcc");

export interface SeabedOptions { resolution: number; exag: number; shadows: boolean; wireframe: boolean; }
export interface SeabedStats { resolution: number; shadows: boolean; fps: number; frameMs: number; calls: number; triangles: number; geometries: number; }

const SIZE = 10;

/**
 * 3Dの側の持ち物（レンダラー・シーン・カメラ・描画ループ）をまとめたクラス。
 * Reactからは「作る・値を渡す・捨てる」の3つだけを呼ぶ
 */
export class SeabedScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
  private sun = new THREE.DirectionalLight(0xffffff, 2.6);
  private terrain: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | null = null;
  private opts: SeabedOptions;
  private resizeObserver: ResizeObserver;
  private frames = 0;
  private acc = 0;
  private last = performance.now();
  onStats: (s: SeabedStats) => void = () => {};

  constructor(private canvas: HTMLCanvasElement, opts: SeabedOptions) {
    this.opts = opts;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene.background = new THREE.Color(0xdde6e8);
    this.camera.position.set(9, 8, 9);
    this.camera.lookAt(0, -1, 0);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 1.4));
    this.sun.position.set(-6, 6, 3);
    Object.assign(this.sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 20 });
    this.sun.shadow.bias = -0.0005;
    this.scene.add(this.sun);
    this.buildTerrain();
    this.applyShadows();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    this.resize();
    this.renderer.setAnimationLoop(() => this.frame());
  }

  /** Reactの状態が変わったときに呼ぶ。形が変わる値だけ作り直し、それ以外は値を差し替える */
  update(next: SeabedOptions) {
    const prev = this.opts;
    this.opts = next;
    if (next.resolution !== prev.resolution || next.exag !== prev.exag) this.buildTerrain();
    if (next.wireframe !== prev.wireframe && this.terrain) this.terrain.material.wireframe = next.wireframe;
    if (next.shadows !== prev.shadows) this.applyShadows();
    this.frames = 0; this.acc = 0; this.last = performance.now();   // 前の条件の数値を混ぜない
  }

  /** 使い終わったら必ず呼ぶ。GPUのメモリと描画ループ・監視を片付ける */
  dispose() {
    this.renderer.setAnimationLoop(null);
    this.resizeObserver.disconnect();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose();
    });
    this.renderer.dispose();
  }

  private buildTerrain() {
    if (this.terrain) {
      this.scene.remove(this.terrain);
      this.terrain.geometry.dispose();
      this.terrain.material.dispose();
    }
    const n = this.opts.resolution, depth = makeHarborDepth(n);
    const pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), c = new THREE.Color();
    for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
      const i = iz * n + ix, d = depth[i];
      pos.set([(ix / (n - 1) - 0.5) * SIZE, Number.isNaN(d) ? 0.3 : -d * this.opts.exag / 100, (iz / (n - 1) - 0.5) * SIZE], i * 3);
      if (Number.isNaN(d)) c.copy(LAND);
      else { const t = Math.min(1, d / 26) * (STOPS.length - 1), k = Math.min(STOPS.length - 2, Math.floor(t)); c.copy(STOPS[k]).lerp(STOPS[k + 1], t - k); }
      col.set([c.r, c.g, c.b], i * 3);
    }
    const index: number[] = [];
    for (let iz = 0; iz < n - 1; iz++) for (let ix = 0; ix < n - 1; ix++) { const a = iz * n + ix; index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    this.terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, wireframe: this.opts.wireframe }));
    this.terrain.castShadow = this.terrain.receiveShadow = true;
    this.scene.add(this.terrain);
  }

  private applyShadows() {
    this.renderer.shadowMap.enabled = this.opts.shadows;
    this.sun.castShadow = this.opts.shadows;
    // 影の有無を変えたら、シェーダーを作り直す印を付ける
    this.scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true; });
  }

  private resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private frame() {
    const t0 = performance.now();
    this.scene.rotation.y += 0.002;
    this.renderer.render(this.scene, this.camera);
    this.acc += performance.now() - t0;
    this.frames++;
    const now = performance.now();
    if (now - this.last > 500) {
      const info = this.renderer.info;
      this.onStats({
        resolution: this.opts.resolution,
        shadows: this.opts.shadows,
        fps: Math.round(this.frames * 1000 / (now - this.last)),
        frameMs: this.acc / this.frames,
        calls: info.render.calls,
        triangles: info.render.triangles,
        geometries: info.memory.geometries,
      });
      this.frames = 0; this.acc = 0; this.last = now;
    }
  }
}
