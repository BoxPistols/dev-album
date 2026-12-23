// 画面いっぱいの四角形に1回描いて、計算の結果を画像に残す道具。空・波・泡の下ごしらえに使う
import * as THREE from "three";

export type Uniforms = Record<string, THREE.IUniform>;

const board = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
board.frustumCulled = false;
const table = new THREE.Scene();
table.add(board);
const eye = new THREE.Camera();

/** 画素ごとの計算を1つ作る。fragmentShaderは、`in vec2 vUv`と`out vec4`を自分で書く */
export function makePass(fragmentShader: string, uniforms: Uniforms = {}, options: THREE.ShaderMaterialParameters = {}) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms,
    vertexShader: "out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `precision highp sampler2D; precision highp sampler3D;${fragmentShader}`,
    ...options,
  });
}

/** 計算の結果を、targetに描く。描く先と消し方は、終わったら元に戻す（React Three Fiberの描画を邪魔しないため） */
export function drawPass(gl: THREE.WebGLRenderer, pass: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget, layer = 0) {
  const before = gl.getRenderTarget(), { autoClear } = gl;
  gl.autoClear = false;
  board.material = pass;
  gl.setRenderTarget(target, layer);
  gl.render(table, eye);
  gl.setRenderTarget(before);
  gl.autoClear = autoClear;
}

/** 1を超える明るさも残せる画像（半精度の小数） */
export const hdrTarget = (width: number, height: number, options: THREE.RenderTargetOptions = {}) =>
  new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, depthBuffer: false, ...options });

/** 計算の量を控える端末か（スマートフォンと、GPUの代わりにCPUで描く環境） */
export function isModest(gl: THREE.WebGLRenderer) {
  const context = gl.getContext(), info = context.getExtension("WEBGL_debug_renderer_info");
  const name = info ? String(context.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  return /SwiftShader|llvmpipe|Basic Render/i.test(name) || window.matchMedia("(pointer: coarse)").matches;
}
