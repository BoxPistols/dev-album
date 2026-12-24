import { compileProject } from "@/features/nextjs/core/compile";
import { makeProblem } from "@/features/nextjs/core/problems";
import type { CompiledModule, Problem } from "@/features/nextjs/core/types";
import type { Files } from "../types";
import { ENTRY } from "./names";

/** 仮想のプロジェクトを、画面で動かせる形に変換する。変換と間違いの説明は、Next.jsの模擬環境の物を使う */

const PROVIDED: ReadonlySet<string> = new Set([
  "react",
  "react-dom",
  "react-dom/client",
  "react/jsx-runtime",
  "react/jsx-dev-runtime",
  "react-router",
  "react-router-dom",
]);

export interface Project {
  modules: CompiledModule[];
  problems: Problem[];
  /** React Routerを読み込むか */
  usesRouter: boolean;
  /** Tailwind CSSを読み込むCSS。使わなければ空 */
  tailwind: string;
}

/** サーバーの部品が無いなど、Next.jsと違うところの直し方に差し替える */
export function explain(problem: Problem): Problem {
  if (problem.code === "async-client")
    return { ...problem, hint: "部品には、asyncを付けられません。asyncを外し、データはuseEffectの中で読んで、useStateに入れます。" };
  // 返事が届かないときに、runtime/api.tsのfetchが投げる文
  if (problem.message === "Failed to fetch")
    return { ...problem, hint: "返事が届きませんでしたが、失敗を受け止める所がありません。fetchをtryで囲み、catchの中でエラーの文を出します。" };
  if (problem.code !== "package-missing") return problem;
  const spec = /resolve '([^']+)'/.exec(problem.message)?.[1] ?? "";
  return {
    ...problem,
    hint: `${spec}は、この枠には入っていません。react・react-dom・react-routerと、このプロジェクトの中のファイルを読み込めます。`,
  };
}

export function buildProject(files: Files): Project {
  const { modules, problems } = compileProject(files, PROVIDED);
  if (!(ENTRY in files)) problems.push(makeProblem("module-not-found", ENTRY));
  return {
    modules,
    problems: problems.map(explain),
    usesRouter: Object.values(files).some((code) => /["']react-router(-dom)?["']/.test(code)),
    tailwind: modules.flatMap((module) => module.tailwind ?? []).join("\n"),
  };
}
