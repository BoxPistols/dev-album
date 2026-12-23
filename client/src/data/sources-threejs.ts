// Three.jsマニュアルが依拠する一次情報。海のシェーダー編の分をここに書き、ほかの編は編ごとのファイルに分ける。
// 書式と規則はsources.tsと同じ（引用は逐語のみ）。
// 論文の多くはPDFで配られていて、本文を機械で照合できない。著者の公開実装や、論文名を挙げている公式の実装を出典にしている。
import type { Source } from "./sources";
import { THREEJS_BASICS_SOURCES } from "./sources-threejs-basics";
import { THREEJS_DATAVIZ_SOURCES } from "./sources-threejs-dataviz";
import { THREEJS_GAME_SOURCES } from "./sources-threejs-game";
import { THREEJS_PRACTICAL_SOURCES } from "./sources-threejs-practical";

const GITHUB_RAW = "https://raw.githubusercontent.com";
const HILLAIRE = `${GITHUB_RAW}/sebh/UnrealEngineSkyAtmosphere/183ead5bdacc701b3b626347a680a2f3cd3d4fbd`;
const HORVATH = `${GITHUB_RAW}/blackencino/EncinoWaves/b7db46962e8405e2c7fb91b3eb7fda03d78489d4`;
const BLENDER_GLARE = `${GITHUB_RAW}/blender/blender/v4.2.0/source/blender/compositor/realtime_compositor/shaders`;

const FINISH = "/threejs/ocean/finish";
const SKY = "/threejs/ocean/sky";
const FFT = "/threejs/ocean/fft";
const SURFACE = "/threejs/ocean/surface";
const HDR = "/threejs/ocean/hdr";
const VOYAGE = "/threejs/ocean/voyage";
const GAME_CAMERA = "/threejs/game-dev/camera";

const OCEAN_SOURCES: Source[] = [
  {
    id: "ocean-hillaire-readme",
    title: "UnrealEngineSkyAtmosphere: README（Sébastien Hillaire、2020年の論文の実装）",
    url: `${HILLAIRE}/README.md`,
    kind: "official-repo",
    verifiedAt: "2026-12-23",
    quotes: [
      "This is the project accompanying the paper `A Scalable and Production Ready Sky and Atmosphere Rendering Technique` presented at",
    ],
    usedBy: [SKY],
  },
  {
    id: "ocean-hillaire-coefficients",
    title: "UnrealEngineSkyAtmosphere: 空気・ちり・オゾンの係数",
    url: `${HILLAIRE}/Application/SkyAtmosphereCommon.cpp`,
    kind: "official-repo",
    verifiedAt: "2026-12-23",
    quotes: [
      "info.rayleigh_scattering = { 0.005802f, 0.013558f, 0.033100f };",
      "info.mie_scattering = { 0.003996f, 0.003996f, 0.003996f };",
      "info.mie_extinction = { 0.004440f, 0.004440f, 0.004440f };",
      "info.absorption_extinction = { 0.000650f, 0.001881f, 0.000085f };",
    ],
    usedBy: [SKY],
  },
  {
    id: "ocean-hillaire-multiscattering",
    title: "UnrealEngineSkyAtmosphere: 何度も散る光を、等比級数の和で求める所",
    url: `${HILLAIRE}/Resources/RenderSkyRayMarching.hlsl`,
    kind: "official-repo",
    verifiedAt: "2026-12-23",
    quotes: ["const float3 SumOfAllMultiScatteringEventsContribution = 1.0f / (1.0 - r);"],
    usedBy: [SKY],
  },
  {
    id: "ocean-godot-clouds",
    title: "Godot公式デモ: 立体の雲のシェーダー（Schneiderの2015年の講演を出典に挙げている）",
    url: `${GITHUB_RAW}/godotengine/godot-demo-projects/64e8cd6dd1495acf1dfa1461d632b9b18abeab0e/3d/sky_shaders/sky_volumetric_clouds.gdshader`,
    kind: "official-repo",
    verifiedAt: "2026-12-23",
    quotes: ["A. Schneider. “The Real-Time Volumetric Cloudscapes Of Horizon: Zero Dawn”."],
    usedBy: [SKY],
  },
  {
    id: "ocean-oz-volumes",
    title: "Christopher Kulla: 発表の一覧（雲の多重散乱の近似を発表した2013年の講演）",
    url: `${GITHUB_RAW}/fpsunflower/ckulla/cec05ec5b328d152d782da039aef87e1e226e052/index.html`,
    kind: "official-post",
    verifiedAt: "2026-12-23",
    quotes: ["Oz the Great and Volumetric (Siggraph 2013 Talks)"],
    usedBy: [SKY],
  },
  {
    id: "ocean-rayleigh",
    title: "Wikipedia: Rayleigh scattering",
    url: "https://en.wikipedia.org/w/index.php?title=Rayleigh_scattering&oldid=1391582550",
    kind: "secondary",
    verifiedAt: "2026-12-23",
    quotes: [
      "Since blue light wavelengths scatter more, the diffuse sky seen in daytime is blue.",
      "the amount of scattering is inversely proportional to the fourth power of the wavelength",
    ],
    note: "物理の教科書に載る式で、日付を固定した記事で文面を確かめられる。係数の値は、この記事ではなくHillaireの実装に合わせている",
    usedBy: [SKY],
  },
  {
    id: "ocean-sunset",
    title: "Wikipedia: Sunset",
    url: "https://en.wikipedia.org/w/index.php?title=Sunset&oldid=1391173555",
    kind: "secondary",
    verifiedAt: "2026-12-23",
    quotes: [
      "the blue and green components are removed almost completely, leaving the longer wavelength orange and red hues we see at those times.",
    ],
    note: "夕焼けが赤い理由の説明。日付を固定した記事で文面を確かめられる",
    usedBy: [SKY],
  },
  {
    id: "ocean-horvath-readme",
    title: "EncinoWaves: README（Christopher J. Horvath、2015年の論文の実装）",
    url: `${HORVATH}/README.md`,
    kind: "official-repo",
    verifiedAt: "2026-12-23",
    quotes: ["In Proceedings of the 2015 Symposium on Digital Production (DigiPro '15), Los Angeles, Aug. 8, 2015, pp. 29-39."],
    usedBy: [FFT],
  },
  {
    id: "ocean-horvath-dispersion",
    title: "EncinoWaves: 波の長さと揺れの速さの関係",
    url: `${HORVATH}/src/EncinoWaves/Dispersion.h`,
    kind: "official-repo",
    verifiedAt: "2026-12-23",
    quotes: [
      "omega^2 = ( g*k + (sigma/rho)k^3 ) tanh( k * h )",
      "A simple deep water dispersion relationship, in which ocean depth is vastly",
      "o_omega    = std::sqrt(std::abs(m_gravity * i_k));",
    ],
    usedBy: [FFT, "/threejs/dataviz/glsl-basics"],
  },
  {
    id: "ocean-horvath-direction",
    title: "EncinoWaves: 波を進める向き（時間の符号）",
    url: `${HORVATH}/src/EncinoWaves/Propagation.h`,
    kind: "official-repo",
    verifiedAt: "2026-12-23",
    quotes: ["const complex_type fwd(cosOmegaT, -sinOmegaT);"],
    usedBy: [FFT],
  },
  {
    id: "ocean-jonswap",
    title: "Wikipedia: Wind wave（JONSWAPの1973年の報告の書誌）",
    url: "https://en.wikipedia.org/w/index.php?title=Wind_wave&oldid=1392750511",
    kind: "secondary",
    verifiedAt: "2026-12-23",
    quotes: ["Measurements of wind-wave growth and swell decay during the Joint North Sea Wave Project (JONSWAP)"],
    note: "報告の原本は機械で照合できる形で公開されていないので、書誌の確認に使っている",
    usedBy: [FFT],
  },
  {
    id: "ocean-wafo-jonswap",
    title: "WAFO: 風速と吹き渡る距離から、JONSWAPの係数を求める式",
    url: `${GITHUB_RAW}/wafo-project/pywafo/a7f8e50ea2cc188461249818efd58afa47c68d86/src/wafo/spectrum/models.py`,
    kind: "secondary",
    verifiedAt: "2026-12-23",
    quotes: ["Return Jonswap seastate from windspeed and fetch", "A = 0.076 * zeta ** (-0.22)"],
    note: "海洋の波の解析に使われている公開ツールで、式と定数をコードで確かめられる",
    usedBy: [FFT],
  },
  {
    id: "ocean-fft-cost",
    title: "KastnerRGの授業資料: FFTで計算の量が減る理由",
    url: `${GITHUB_RAW}/KastnerRG/Read_the_docs/76cd7c7e20f6146527892402f8788d97580b4e39/docs/project4.rst`,
    kind: "secondary",
    verifiedAt: "2026-12-23",
    quotes: ["reduces the runtime from O(N^2) to O(N log N) where N is the number of samples in the input signal."],
    note: "FPGAの教科書を書いた研究室の授業資料。計算の量の一般的な説明として使っている",
    usedBy: [FFT],
  },
  {
    id: "ocean-bruneton-lighting",
    title: "海面の反射の式（Bruneton・Neyret・Holzschuchの2010年の論文を元にした実装）",
    url: `${GITHUB_RAW}/jdupuy/whitecaps/dfeaa0bdbcc74ff64926cf55bcc5e7ca83c1f70c/ocean.glsl`,
    kind: "official-repo",
    verifiedAt: "2026-12-23",
    quotes: [
      "Real-time Realistic Ocean Lighting using Seamless Transitions from Geometry to BRDF",
      "return max(0.0, (exp(-v * v) - v * sqrt(M_PI) * erfc(v)) / (2.0 * v * sqrt(M_PI)));",
    ],
    usedBy: [SURFACE],
  },
  {
    id: "ocean-lean-mapping",
    title: "PBR-White-Paper（LEAN Mapping、2010年の書誌）",
    url: `${GITHUB_RAW}/QianMo/PBR-White-Paper/a839f310c0f5e3788693b5782d0d0c693f48f9ad/content/part%204/README.md`,
    kind: "secondary",
    verifiedAt: "2026-12-23",
    quotes: ["Olano, Marc, and Dan Baker, “LEAN Mapping,” in Proceedings of the 2010 ACM SIGGRAPH Symposium on Interactive 3D Graphics and Games"],
    note: "論文の原本は機械で照合できる形で公開されていないので、書誌の確認に使っている",
    usedBy: [SURFACE],
  },
  {
    id: "ocean-sun-glitter",
    title: "Wikipedia: Sun glitter（CoxとMunkの1954年の研究の書誌を含む）",
    url: "https://en.wikipedia.org/w/index.php?title=Sun_glitter&oldid=1391481020",
    kind: "secondary",
    verifiedAt: "2026-12-23",
    quotes: [
      "Measurement of the Roughness of the Sea Surface from Photographs of the Sun's Glitter",
      "a viewer in the right position will see many small images of the sun, formed by portions of waves that are oriented correctly to reflect the sun's light to the viewer's eyes.",
    ],
    note: "きらめきの仕組みの説明と、論文の書誌の確認に使っている。日付を固定した記事で文面を確かめられる",
    usedBy: [SURFACE],
  },
  {
    id: "ocean-beaufort",
    title: "Wikipedia: Beaufort scale（風力7の海面の様子）",
    url: "https://en.wikipedia.org/w/index.php?title=Beaufort_scale&oldid=1390640738",
    kind: "secondary",
    verifiedAt: "2026-12-23",
    quotes: ["white foam from breaking waves begins to be blown in streaks along the direction of the wind"],
    note: "気象機関が使う階級の説明を並べた表。日付を固定した記事で文面を確かめられる",
    usedBy: [SURFACE],
  },
  {
    id: "ocean-bloom-downsample",
    title: "Blender 4.2: にじみの縮小（明るい点の重みを下げる処理を含む）",
    url: `${BLENDER_GLARE}/compositor_glare_bloom_downsample.glsl`,
    kind: "official-repo",
    verifiedAt: "2026-12-23",
    quotes: [
      "Reduce the contributions of fireflies on the result by reducing each group of pixels using a Karis brightness weighted sum.",
      "This is described in slide 168 titled \"Fireflies - Partial Karis Average\".",
    ],
    usedBy: [HDR],
  },
  {
    id: "ocean-bloom-upsample",
    title: "Blender 4.2: にじみの拡大",
    url: `${BLENDER_GLARE}/compositor_glare_bloom_upsample.glsl`,
    kind: "official-repo",
    verifiedAt: "2026-12-23",
    quotes: ["As more tent filter upsampling passes are applied, the result approximates a large sized Gaussian filter."],
    usedBy: [HDR],
  },
  {
    id: "ocean-agx-config",
    title: "AgX（Troy Sobotka）の設定ファイル",
    url: `${GITHUB_RAW}/sobotka/AgX/a66ad4b1e74952531d95634d60fe25de0025462e/config.ocio`,
    kind: "official-repo",
    verifiedAt: "2026-12-23",
    quotes: ["allocation: lg2, vars: [-12.47393, 4.026069]"],
    usedBy: [HDR],
  },
  {
    id: "ocean-three-agx",
    title: "three.js r160: AgXのトーンマッピング",
    url: `${GITHUB_RAW}/mrdoob/three.js/r160/src/renderers/shaders/ShaderChunk/tonemapping_pars_fragment.glsl.js`,
    kind: "official-repo",
    verifiedAt: "2026-12-23",
    quotes: [
      "// https://iolite-engine.com/blog_posts/minimal_agx_implementation",
      "// Input and output encoded as Linear-sRGB.",
    ],
    usedBy: [HDR],
  },
  {
    id: "ocean-filament-exposure",
    title: "Physically Based Rendering in Filament: 自動露出",
    url: `${GITHUB_RAW}/google/filament/v1.51.0/docs/Filament.md.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "The result is the average log luminance of the scene.",
      "This technique can be unstable and its output should be smoothed over time.",
    ],
    usedBy: [HDR],
  },
  {
    id: "ocean-dither",
    title: "Wikipedia: Dither",
    url: "https://en.wikipedia.org/wiki/Dither",
    kind: "secondary",
    verifiedAt: "2026-12-23",
    quotes: ["preventing large-scale patterns such as color banding in images."],
    note: "画面の色に直す前に雑音を足すと、しま模様を防げるという一般的な説明として使っている",
    usedBy: [HDR],
  },
  {
    id: "ocean-mdn-webgl-readback",
    title: "MDN: WebGL best practices",
    url: "https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "Operations like readPixels and getBufferSubData are typically synchronous, but using the same APIs, non-blocking, asynchronous data readback can be achieved.",
      "Instead, use GPU-GPU readPixels in conjunction with async data readback.",
      "A common (and easy) way to trade off quality for speed is rendering into a smaller back buffer, and upscaling the result.",
      "draw calls into fewer, larger draw calls will generally improve performance.",
    ],
    usedBy: [VOYAGE, "/threejs/dataviz/performance"],
  },
  {
    id: "ocean-webgl2-spec",
    title: "WebGL 2.0 Specification",
    url: `${GITHUB_RAW}/KhronosGroup/WebGL/5ff5ab40879a8115d7f674b3e7cf92fc0f5ba849/specs/latest/2.0/index.html`,
    kind: "standard",
    verifiedAt: "2026-12-23",
    quotes: [
      "This is a blocking operation, as WebGL must completely finish all previous writes into the source buffer in order to return a result.",
    ],
    usedBy: [VOYAGE],
  },
  {
    id: "ocean-three-pmrem",
    title: "three.js r160: PMREMGenerator",
    url: `${GITHUB_RAW}/mrdoob/three.js/r160/docs/api/en/extras/PMREMGenerator.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "This allows different levels of blur to be quickly accessed based on material roughness.",
      "Specifies a blur radius in radians to be applied to the scene before PMREM generation.",
    ],
    usedBy: [VOYAGE, "/threejs/dataviz/shading"],
  },
  {
    id: "ocean-wcag-pause",
    title: "WCAG 2.2: 達成基準2.2.2 Pause, Stop, Hide",
    url: "https://www.w3.org/TR/2024/REC-WCAG22-20241212/",
    kind: "standard",
    verifiedAt: "2026-12-23",
    quotes: [
      "For any moving, blinking or scrolling information that (1) starts automatically, (2) lasts more than five seconds, and (3) is presented in parallel with other content",
    ],
    usedBy: [FINISH],
  },
  {
    id: "ocean-mdn-reduced-motion",
    title: "MDN: prefers-reduced-motion",
    url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "The prefers-reduced-motion CSS media feature is used to detect if a user has enabled a setting on their device to minimize the amount of non-essential motion.",
      "Such animations can trigger discomfort for those with vestibular motion disorders.",
    ],
    usedBy: [FINISH, GAME_CAMERA],
  },
];

/** 編ごとに書いた出典を、1つにまとめたもの */
export const THREEJS_SOURCES: Source[] = [
  ...THREEJS_BASICS_SOURCES,
  ...OCEAN_SOURCES,
  ...THREEJS_DATAVIZ_SOURCES,
  ...THREEJS_GAME_SOURCES,
  ...THREEJS_PRACTICAL_SOURCES,
];
