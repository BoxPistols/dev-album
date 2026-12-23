// @vitest-environment node
import { parseAst } from "vite";
import { describe, expect, it } from "vitest";
import { flightDemo, type FlightPage } from "./flight";
import { harborDemo, type HarborDemoName } from "./harbor";
import { basicsDemo, BASICS_DEMO_NAMES } from "./lighthouse";
import { seaDemo, type SeaPage } from "./sea";

// 部品をつないだコードに、どこにも宣言の無い名前が残っていないかを調べる。
// 部品の側で名前を変えると、それを使う別の部品が動かした時に止まる。構文としては正しいので、読み込むだけでは分からない

interface Node { type: string; [key: string]: unknown }
const isNode = (value: unknown): value is Node => typeof value === "object" && value !== null && "type" in value;
const childrenOf = (node: Node) => Object.values(node).flat().filter(isNode);

/** 宣言の左側（分割代入を含む）から、作られる名前を取り出す */
function boundNames(target: Node): string[] {
  switch (target.type) {
    case "Identifier": return [target.name as string];
    case "ObjectPattern": return (target.properties as Node[]).flatMap((p) => boundNames((p.value ?? p.argument) as Node));
    case "ArrayPattern": return (target.elements as (Node | null)[]).flatMap((item) => (item ? boundNames(item) : []));
    case "AssignmentPattern": return boundNames(target.left as Node);
    case "RestElement": return boundNames(target.argument as Node);
    default: return [];
  }
}

/** 使っているのに宣言が無い名前。有効範囲は見ずに、コードのどこかに宣言があれば良いものとする */
function missingNames(code: string): string[] {
  const declared = new Set<string>(), used = new Set<string>();
  const declare = (...targets: unknown[]) => {
    for (const target of targets.flat().filter(isNode)) for (const name of boundNames(target)) declared.add(name);
  };
  const visit = (node: Node) => {
    if (node.type === "Identifier") used.add(node.name as string);
    if (node.type === "VariableDeclarator") declare(node.id);
    if (/Function|^Class/.test(node.type)) declare(node.id, node.params);
    if (node.type === "CatchClause") declare(node.param);
    if (/^Import.*Specifier$/.test(node.type)) declare(node.local);
    // `a.b`や`{ b: 1 }`のbは、変数ではなくプロパティの名前
    const label = node.computed ? undefined : node.type === "MemberExpression" ? node.property : node.key;
    for (const child of childrenOf(node)) if (child !== label) visit(child);
  };
  visit(parseAst(code) as unknown as Node);
  return [...used].filter((name) => !declared.has(name) && !(name in globalThis) && !BROWSER.has(name));
}

/** デモの枠の中に、はじめからある名前 */
const BROWSER = new Set(["THREE", "window", "document", "matchMedia", "IntersectionObserver", "Path2D", "innerWidth", "innerHeight"]);

const FLIGHT: FlightPage[] = ["overview", "aircraft", "terrain", "physics", "camera", "hud-gameloop"];
const HARBOR: HarborDemoName[] = [
  "overview", "smallGrid", "grid", "contour", "light", "shadow", "glsl", "waves", "modelWater", "deep", "school", "snow", "picking", "workflow",
];
const SEA: SeaPage[] = ["sky", "fft", "surface", "hdr", "voyage"];
const DEMOS = [
  ...SEA.map((name) => [`海：${name}`, seaDemo(name)] as const),
  ...HARBOR.map((name) => [`データ可視化：${name}`, harborDemo(name)] as const),
  ...FLIGHT.map((name) => [`開発編：${name}`, flightDemo(name)] as const),
  ...BASICS_DEMO_NAMES.map((name) => [`基礎編：${name}`, basicsDemo(name)] as const),
];

describe("デモのコードに残った、宣言の無い名前", () => {
  it.each(DEMOS)("%s", (_, parts) => {
    expect(missingNames(parts.map(({ code }) => code).join("\n"))).toEqual([]);
  });

  it("宣言の無い名前だけを見つける", () => {
    const code = "const { a, b: [c = 1], ...rest } = box; function f(x, { y }) { try { x.p + y } catch (e) { e; } } f(a, { k: c, rest }); gone + `${lost}`;";
    expect(missingNames(code)).toEqual(["box", "gone", "lost"]);
  });
});
