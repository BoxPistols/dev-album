// Three.jsマニュアルの模型づくり編が依拠する一次情報。書式と規則はsources.tsと同じ（引用は逐語のみ）。
// マニュアルは、記録を取ったバージョン（5.3）に固定してある。
import type { Source } from "./sources";

const MANUAL = "https://docs.blender.org/manual/en/5.3";
const LIGHTHOUSE = "/threejs/modeling/lighthouse";

export const THREEJS_MODELING_SOURCES: Source[] = [
  {
    id: "modeling-license",
    title: "Blender 5.3 Manual: About Free Software and the GPL（作った物にはGPLがかからない）",
    url: `${MANUAL}/getting_started/about/license.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-27",
    quotes: ["The GPL only applies to the Blender application and not the artwork you create with it"],
    usedBy: [LIGHTHOUSE],
  },
  {
    id: "modeling-extension-licenses",
    title: "Blender 5.3 Manual: Extension Licenses（アドオンのライセンス）",
    url: `${MANUAL}/advanced/extensions/licenses.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-27",
    quotes: ["The required license is GNU General Public License v3.0 or later"],
    usedBy: [LIGHTHOUSE],
  },
  {
    id: "modeling-command-line",
    title: "Blender 5.3 Manual: Command Line Arguments（画面を出さない実行）",
    url: `${MANUAL}/advanced/command_line/arguments.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-27",
    quotes: [
      "Run in background (often used for UI-less rendering).",
      "Set the exit-code in [0..255] to exit if a Python exception is raised (only for scripts executed from the command line), zero disables.",
      "Arguments are executed in the order they are given.",
    ],
    usedBy: [LIGHTHOUSE],
  },
  {
    id: "modeling-gltf",
    title: "Blender 5.3 Manual: glTF 2.0（両面表示の決まり方）",
    url: `${MANUAL}/addons/scene_gltf2.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-27",
    quotes: ["The inverse of this setting controls glTF’s DoubleSided flag."],
    usedBy: [LIGHTHOUSE],
  },
  {
    id: "modeling-overlays",
    title: "Blender 5.3 Manual: Viewport Overlays（面の向きの表示）",
    url: `${MANUAL}/editors/3dview/display/overlays.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-27",
    quotes: ["Highlights the backside of faces in red."],
    usedBy: [LIGHTHOUSE],
  },
  {
    id: "modeling-normals",
    title: "Blender 5.3 Manual: Normals（面の向きをそろえる）",
    url: `${MANUAL}/modeling/meshes/editing/mesh/normals.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-27",
    quotes: ["Flips the orientation of the selected faces where necessary, making them all point outward (or inward)."],
    usedBy: [LIGHTHOUSE],
  },
  {
    id: "modeling-apply",
    title: "Blender 5.3 Manual: Apply（拡大率の適用）",
    url: `${MANUAL}/scene_layout/object/editing/apply.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-27",
    quotes: ["Applying transforms resets an object’s Location , Rotation , or Scale values while visually keeping the object in place."],
    usedBy: [LIGHTHOUSE],
  },
  {
    id: "modeling-navigation",
    title: "Blender 5.3 Manual: Navigation（視点の操作）",
    url: `${MANUAL}/editors/3dview/navigate/navigation.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-27",
    quotes: ["Rotate the view around the point of interest by clicking and dragging MMB on the viewport’s area."],
    usedBy: [LIGHTHOUSE],
  },
  {
    id: "modeling-modes",
    title: "Blender 5.3 Manual: Object Modes（編集モード）",
    url: `${MANUAL}/editors/3dview/modes.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-27",
    quotes: ["Pressing Tab will toggle Edit Mode for objects that support it."],
    usedBy: [LIGHTHOUSE],
  },
  {
    id: "modeling-selecting",
    title: "Blender 5.3 Manual: Selecting: Introduction（頂点・辺・面の選択）",
    url: `${MANUAL}/modeling/meshes/selecting/introduction.html`,
    kind: "official-docs",
    verifiedAt: "2026-12-27",
    quotes: ["there are three different selection modes: Vertex, Edge, and Face."],
    usedBy: [LIGHTHOUSE],
  },
];
