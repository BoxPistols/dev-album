import type { ComponentProps } from "react";
import CoursePage from "@/features/course/ui/CoursePage";
import { Code, PageLink, ALL_CODE_ID } from "@/features/course/ui/parts";
import { getPageByPath, getPreviousPage } from "@/lib/navigation";

/** Rustを入れて、プロジェクトを作るページ */
const SETUP = getPageByPath("/rust/model/setup")!;
/** ブラウザで動く形を、はじめて作るページ */
const WASM = getPageByPath("/rust/web/wasm")!;
/** コードを変えないので、全コードを載せていないページ */
const NO_CODE = "/rust/web/publish";

/** 途中のページから始める人に、先に要るものの場所を示す */
function StartHere({ path }: { path: string }) {
  let previous = getPreviousPage(path);
  if (previous?.path === NO_CODE) previous = getPreviousPage(NO_CODE);
  if (!previous || previous.step < SETUP.step) return null;
  return (
    <p className="text-xs leading-relaxed text-muted-foreground">
      このページから始めるときは、
      <PageLink href={SETUP.path}>STEP {SETUP.step}</PageLink>
      のとおりに、Rustを入れてプロジェクトを作ります。できたフォルダに、
      <PageLink href={`${previous.path}#${ALL_CODE_ID}`}>
        STEP {previous.step}までの全コード
      </PageLink>
      を写します。
      {previous.step >= WASM.step && (
        <>
          続けて、
          <PageLink href={WASM.path}>STEP {WASM.step}</PageLink>
          のとおりに<Code>wasm-pack</Code>を入れ、ビルドします。
        </>
      )}
    </p>
  );
}

/** Rustの講座のページの枠 */
export default function RustPage(
  props: Omit<ComponentProps<typeof CoursePage>, "startHere">,
) {
  return <CoursePage {...props} startHere={<StartHere path={props.path} />} />;
}
