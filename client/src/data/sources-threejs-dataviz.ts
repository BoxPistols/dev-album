// Three.jsマニュアルのデータ可視化編が依拠する一次情報。書式と規則はsources.tsと同じ（引用は逐語のみ）。
// 光や波の用語は、改訂番号を固定した百科事典の記事で確かめている。描画の時間や影の縞が消える値は、デモを動かして測っている。
import type { Source } from "./sources";

const GITHUB_RAW = "https://raw.githubusercontent.com";
const THREE = `${GITHUB_RAW}/mrdoob/three.js/r160`;

const OVERVIEW = "/threejs/dataviz/overview";
const GRID = "/threejs/dataviz/grid-terrain";
const COLOR = "/threejs/dataviz/color-mapping";
const SHADING = "/threejs/dataviz/shading";
const GLSL = "/threejs/dataviz/glsl-basics";
const UNDERWATER = "/threejs/dataviz/underwater";
const PARTICLES = "/threejs/dataviz/particles";
const PICKING = "/threejs/dataviz/picking";
const REACT = "/threejs/dataviz/react";
const PERFORMANCE = "/threejs/dataviz/performance";
const WORKFLOW = "/threejs/dataviz/workflow";

export const THREEJS_DATAVIZ_SOURCES: Source[] = [
  {
    id: "dataviz-mdn-math-random",
    title: "MDN: Math.random()",
    url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/random",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "The implementation selects the initial seed to the random number generation algorithm; it cannot be chosen or reset by the user.",
    ],
    usedBy: [OVERVIEW],
  },
  {
    id: "dataviz-three-spherical",
    title: "three.js r160: Spherical",
    url: `${THREE}/docs/api/en/math/Spherical.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "polar angle in radians from the y (up) axis",
      "The poles (phi) are at the positive and negative y axis. The equator (theta) starts at positive z.",
    ],
    usedBy: [OVERVIEW],
  },
  {
    id: "dataviz-three-buffer-geometry",
    title: "three.js r160: BufferGeometry",
    url: `${THREE}/docs/api/en/core/BufferGeometry.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "For indexed geometries, the method sets each vertex normal to be the average of the face normals of the faces that share that vertex.",
      "Allows for vertices to be re-used across multiple triangles",
    ],
    usedBy: [GRID],
  },
  {
    id: "dataviz-wikipedia-nyquist-shannon-sampling-theorem",
    title: "Wikipedia: Nyquist–Shannon sampling theorem",
    url: "https://en.wikipedia.org/w/index.php?title=Nyquist%E2%80%93Shannon_sampling_theorem&oldid=1390069827",
    kind: "secondary",
    verifiedAt: "2026-12-23",
    quotes: [
      "the sampling rate must be at least twice the signal's bandwidth.",
    ],
    note: "信号処理の教科書に載る定理で、日付を固定した記事で文面を確かめられる。消える砂の波は、デモの格子の細かさを変えて確かめた",
    usedBy: [GRID],
  },
  {
    id: "dataviz-three-line-basic-material",
    title: "three.js r160: LineBasicMaterial",
    url: `${THREE}/docs/api/en/materials/LineBasicMaterial.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "platforms linewidth will always be `1` regardless of the set value.",
    ],
    usedBy: [GRID, PICKING],
  },
  {
    id: "dataviz-three-color-management",
    title: "three.js r160: Color management",
    url: `${THREE}/docs/manual/en/introduction/Color-management.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "RGB components in the Linear-sRGB working color space.",
      "methods will automatically convert these inputs from sRGB to Linear-sRGB in setters, or",
    ],
    usedBy: [COLOR],
  },
  {
    id: "dataviz-three-renderer",
    title: "three.js r160: Renderer Constants（トーンマッピング）",
    url: `${THREE}/docs/api/en/constants/Renderer.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "used to approximate the appearance of high dynamic range (HDR) on the low dynamic range medium of a standard computer monitor or mobile device's screen.",
    ],
    usedBy: [COLOR],
  },
  {
    id: "dataviz-wikipedia-marching-squares",
    title: "Wikipedia: Marching squares",
    url: "https://en.wikipedia.org/w/index.php?title=Marching_squares&oldid=1388800132",
    kind: "secondary",
    verifiedAt: "2026-12-23",
    quotes: [
      "The contour is ambiguous at saddle points.",
      "It is possible to resolve the ambiguity by using the average data value for the center of the cell",
    ],
    note: "線がまたぐ点を値の差の比で決めることと、4辺ともまたぐマスを平均値で選ぶことは、記事の説明とデモのコードで一致する。記事にある16通りの表は使わず、辺を順に調べている",
    usedBy: [COLOR],
  },
  {
    id: "dataviz-three-light-shadow",
    title: "three.js r160: LightShadow",
    url: `${THREE}/docs/api/en/lights/shadows/LightShadow.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "Shadow map bias, how much to add or subtract from the normalized depth when deciding whether a surface is in shadow.",
      "Defines how much the position used to query the shadow map is offset along the object normal.",
      "radius has no effect and it is recommended to increase softness by decreasing",
    ],
    usedBy: [SHADING],
  },
  {
    id: "dataviz-three-hemisphere-light",
    title: "three.js r160: HemisphereLight",
    url: `${THREE}/docs/api/en/lights/HemisphereLight.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "A light source positioned directly above the scene, with color fading from the sky color to the ground color.",
    ],
    usedBy: [SHADING],
  },
  {
    id: "dataviz-three-shadow-material",
    title: "three.js r160: ShadowMaterial",
    url: `${THREE}/docs/api/en/materials/ShadowMaterial.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "This material can receive shadows, but otherwise is completely transparent.",
    ],
    usedBy: [SHADING],
  },
  {
    id: "dataviz-wikipedia-terrain-cartography",
    title: "Wikipedia: Terrain cartography",
    url: "https://en.wikipedia.org/w/index.php?title=Terrain_cartography&oldid=1391618424",
    kind: "secondary",
    verifiedAt: "2026-12-23",
    quotes: [
      "The shadows normally follow the convention of top-left lighting in which the light source is placed near the upper-left corner of the map.",
      "using a southern light source can cause multistable perception illusions, in which the topography appears inverted.",
    ],
    note: "地図の陰影の慣習と、南から光を当てたときに山と谷が逆に見える錯覚の説明。日付を固定した記事で文面を確かめられる",
    usedBy: [SHADING],
  },
  {
    id: "dataviz-three-shader-material",
    title: "three.js r160: ShaderMaterial",
    url: `${THREE}/docs/api/en/materials/ShaderMaterial.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "For each fragment, the value of each varying will be smoothly interpolated from the values of adjacent vertices.",
      "Defines whether this material uses lighting; true to pass uniform data related to lighting to this shader. Default is false.",
      "Note that uniforms are refreshed on every frame, so updating the value of the uniform will immediately update the value available to the GLSL code.",
    ],
    usedBy: [GLSL],
  },
  {
    id: "dataviz-three-raw-shader-material",
    title: "three.js r160: RawShaderMaterial",
    url: `${THREE}/docs/api/en/materials/RawShaderMaterial.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "definitions of built-in uniforms and attributes are not automatically prepended to the GLSL shader code.",
    ],
    usedBy: [GLSL],
  },
  {
    id: "dataviz-three-web-gl-program",
    title: "three.js r160: WebGLProgram",
    url: `${THREE}/docs/api/en/renderers/webgl/WebGLProgram.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "uniform mat4 modelMatrix;",
      "uniform vec3 cameraPosition;",
    ],
    usedBy: [GLSL],
  },
  {
    id: "dataviz-gles-fwidth",
    title: "OpenGL ES 3.0のリファレンス: fwidth",
    url: `${GITHUB_RAW}/KhronosGroup/OpenGL-Refpages/main/es3.0/html/fwidth.xhtml`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "return the sum of the absolute derivatives in x and y",
      "the absolute derivatives in x and y using local differencing for the input argument",
    ],
    usedBy: [GLSL],
  },
  {
    id: "dataviz-gles-smoothstep",
    title: "OpenGL ES 3.0のリファレンス: smoothstep",
    url: `${GITHUB_RAW}/KhronosGroup/OpenGL-Refpages/main/es3.0/html/smoothstep.xhtml`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "This is useful in cases where a threshold function with a smooth transition is desired.",
    ],
    usedBy: [GLSL],
  },
  {
    id: "dataviz-water-optical-constants",
    title: "refractiveindex.info: 水の光学定数（Hale・Querry、1973年の測定値の表）",
    url: `${GITHUB_RAW}/polyanskiy/refractiveindex.info-database/main/database/data/main/H2O/nk/Hale.yml`,
    kind: "secondary",
    verifiedAt: "2026-12-23",
    quotes: [
      "Optical constants of water in the 200-nm to 200-µm wavelength region.",
      "0.450 1.337 1.02E-9 0.475 1.336 9.35E-10",
      "0.550 1.333 1.96E-9 0.575 1.333 3.60E-9",
      "0.650 1.331 1.64E-8 0.675 1.331 2.23E-8",
    ],
    note: "1973年に論文で発表された測定値の表を、書誌と一緒に公開しているデータベース。本文の減り方の係数は、表の消衰係数に4πを掛け、波長で割って求めた",
    usedBy: [UNDERWATER],
  },
  {
    id: "dataviz-webgl-water",
    title: "Evan Wallace: WebGL Water（水面の網を海底へ動かし、面積の縮み方から光の揺らぎを求める方法）",
    url: `${GITHUB_RAW}/evanw/webgl-water/master/renderer.js`,
    kind: "official-repo",
    verifiedAt: "2026-12-23",
    quotes: [
      "float oldArea = length(dFdx(oldPos)) * length(dFdy(oldPos));",
      "float newArea = length(dFdx(newPos)) * length(dFdy(newPos));",
    ],
    note: "同じ考え方の公開の実装。この教材のコードは写しではなく、面積を行列式で求め、波の画像から光の向きを決めている",
    usedBy: [UNDERWATER],
  },
  {
    id: "dataviz-wikipedia-electromagnetic-absorption-by-water",
    title: "Wikipedia: Electromagnetic absorption by water",
    url: "https://en.wikipedia.org/w/index.php?title=Electromagnetic_absorption_by_water&oldid=1374627449",
    kind: "secondary",
    verifiedAt: "2026-12-23",
    quotes: [
      "giving rise to an absolute minimum at 418 nm, at which wavelength the attenuation coefficient is about 0.0044",
    ],
    note: "1997年の測定の論文を挙げて、値を示している記事。日付を固定して文面を確かめられる",
    usedBy: [UNDERWATER],
  },
  {
    id: "dataviz-wikipedia-snells-window",
    title: "Wikipedia: Snell's window",
    url: "https://en.wikipedia.org/w/index.php?title=Snell%27s_window&oldid=1354659429",
    kind: "secondary",
    verifiedAt: "2026-12-23",
    quotes: [
      "sees everything above the surface through a cone of light of width of about 96 degrees",
      "compresses a 180° angle of view above water to a 97° angle of view below water",
    ],
    note: "見える円の広さは、屈折の法則と屈折率1.33からも計算できる",
    usedBy: [UNDERWATER],
  },
  {
    id: "dataviz-wikipedia-total-internal-reflection",
    title: "Wikipedia: Total internal reflection",
    url: "https://en.wikipedia.org/w/index.php?title=Total_internal_reflection&oldid=1380935616",
    kind: "secondary",
    verifiedAt: "2026-12-23",
    quotes: [
      "the critical angle is about 49° for incidence from water to air",
    ],
    note: "臨界角は、屈折の法則と屈折率1.33からも計算できる",
    usedBy: [UNDERWATER],
  },
  {
    id: "dataviz-wikipedia-underwater-vision",
    title: "Wikipedia: Underwater vision",
    url: "https://en.wikipedia.org/w/index.php?title=Underwater_vision&oldid=1390664707",
    kind: "secondary",
    verifiedAt: "2026-12-23",
    quotes: [
      "Water preferentially absorbs red light, and to a lesser extent, yellow, green and violet light, so the color that is least absorbed by water is blue light.",
      "with results such as the typically green color in many coastal waters",
      "dark red-brown color of many freshwater rivers and lakes due to dissolved organic matter",
    ],
    note: "水の色と、赤い光から失われることの説明。日付を固定した記事で文面を確かめられる",
    usedBy: [UNDERWATER],
  },
  {
    id: "dataviz-wikipedia-schlicks-approximation",
    title: "Wikipedia: Schlick's approximation",
    url: "https://en.wikipedia.org/w/index.php?title=Schlick%27s_approximation&oldid=1379971082",
    kind: "secondary",
    verifiedAt: "2026-12-23",
    quotes: [
      "As a result, it has become very widely used in modern video games.",
    ],
    note: "1994年の論文で発表された近似式の説明。記事の式に水の屈折率1.33を入れると、本文とデモで使う0.02になる",
    usedBy: [UNDERWATER],
  },
  {
    id: "dataviz-three-material",
    title: "three.js r160: Material",
    url: `${THREE}/docs/api/en/materials/Material.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "An optional callback that is executed immediately before the shader program is compiled.",
      "Unlike properties, the callback is not supported by",
    ],
    usedBy: [UNDERWATER],
  },
  {
    id: "dataviz-wikipedia-marine-snow",
    title: "Wikipedia: Marine snow",
    url: "https://en.wikipedia.org/w/index.php?title=Marine_snow&oldid=1390422775",
    kind: "secondary",
    verifiedAt: "2026-12-23",
    quotes: [
      "is a continuous shower of mostly organic",
      "Marine snow is made up of a variety of mostly organic matter, including dead or dying animals and",
    ],
    note: "用語の説明。日付を固定した記事で文面を確かめられる",
    usedBy: [PARTICLES],
  },
  {
    id: "dataviz-mdn-performance-now",
    title: "MDN: Performance: now() method",
    url: "https://developer.mozilla.org/en-US/docs/Web/API/Performance/now",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "they represent times as floating-point numbers with up to microsecond precision",
      "To offer protection against timing attacks and",
      "Resolution in non-isolated contexts: 100 microseconds",
    ],
    usedBy: [PARTICLES],
  },
  {
    id: "dataviz-three-points-material",
    title: "three.js r160: PointsMaterial",
    url: `${THREE}/docs/api/en/materials/PointsMaterial.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "Will be capped if it exceeds the hardware dependent parameter",
    ],
    usedBy: [PARTICLES],
  },
  {
    id: "dataviz-three-object3d",
    title: "three.js r160: Object3D",
    url: `${THREE}/docs/api/en/core/Object3D.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "Sorting is from lowest to highest renderOrder. Default value is `0`.",
    ],
    usedBy: [PARTICLES],
  },
  {
    id: "dataviz-three-renderer-source",
    title: "three.js r160: 透明な物を並べる順と、画面の外の物を省く判定",
    url: `${THREE}/src/renderers/WebGLRenderer.js`,
    kind: "official-repo",
    verifiedAt: "2026-12-23",
    quotes: [
      "_vector3.copy( geometry.boundingSphere.center );",
      "if ( ! object.frustumCulled || _frustum.intersectsObject( object ) ) {",
    ],
    usedBy: [PARTICLES],
  },
  {
    id: "dataviz-three-raycaster",
    title: "three.js r160: Raycaster",
    url: `${THREE}/docs/api/en/core/Raycaster.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "Intersections are returned sorted by distance, closest first.",
      "X and Y components should be between `-1` and `1`.",
    ],
    usedBy: [PICKING],
  },
  {
    id: "dataviz-react-strict-mode",
    title: "React: StrictMode",
    url: `${GITHUB_RAW}/reactjs/react.dev/main/src/content/reference/react/StrictMode.md`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "When Strict Mode is on, React will also run **one extra setup+cleanup cycle in development for every Effect.**",
    ],
    usedBy: [REACT],
  },
  {
    id: "dataviz-three-how-to-dispose-of-objects",
    title: "three.js r160: How to dispose of objects",
    url: `${THREE}/docs/manual/en/introduction/How-to-dispose-of-objects.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "highlight that these objects are not released automatically. Instead, the application has to use a special API in order to free such resources.",
    ],
    usedBy: [REACT],
  },
  {
    id: "dataviz-three-migration-guide",
    title: "three.js wiki: Migration Guide",
    url: `${GITHUB_RAW}/wiki/mrdoob/three.js/Migration-Guide.md`,
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "`PCFSoftShadowMap` with `WebGLRenderer` is now deprecated. Use `PCFShadowMap` which is now soft as well.",
    ],
    usedBy: [REACT],
  },
  {
    id: "dataviz-mdn-context-lost",
    title: "MDN: WebGLRenderingContext.isContextLost()",
    url: "https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/isContextLost",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "Two or more pages are using the GPU, but together place too high a demand on the GPU, so the browser tells the two contexts that they've lost the connection, then selects one of the two to restore access for.",
      "The user updates their graphics driver on an operating system that allows graphics drivers to be updated without restarting the system.",
    ],
    usedBy: [PERFORMANCE],
  },
  {
    id: "dataviz-mdn-http-409",
    title: "MDN: 409 Conflict",
    url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/409",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "The HTTP 409 Conflict client error response status code indicates a request conflict with the current state of the target resource.",
      "Additionally, you may get a 409 response when uploading a file that is older than the existing one on the server, resulting in a version control conflict.",
    ],
    usedBy: [WORKFLOW],
  },
  {
    id: "dataviz-mdn-http-422",
    title: "MDN: 422 Unprocessable Content",
    url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/422",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "Clients that receive a 422 response should expect that repeating the request without modification will fail with the same error.",
    ],
    usedBy: [WORKFLOW],
  },
  {
    id: "dataviz-mdn-keydown",
    title: "MDN: Element: keydown event",
    url: "https://developer.mozilla.org/en-US/docs/Web/API/Element/keydown_event",
    kind: "official-docs",
    verifiedAt: "2026-12-23",
    quotes: [
      "compositionend may fire before keydown when typing the last character that closes the IME. In these cases, isComposing is false even when the event is part of composition. However, KeyboardEvent.keyCode is still 229 in these cases, so it's still advisable to check keyCode as well, although it's deprecated.",
    ],
    usedBy: [WORKFLOW],
  },
];
