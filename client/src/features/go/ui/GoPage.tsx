import type { ComponentProps } from "react";
import CoursePage from "@/features/course/ui/CoursePage";
import { ALL_CODE_ID, Code, PageLink } from "@/features/course/ui/parts";
import { getPageByPath, getPreviousPage } from "@/lib/navigation";

/** Goを入れて、プロジェクトを作るページ */
const SETUP = getPageByPath("/go/basics/setup")!;
/** 練習用のサイトを、はじめて動かすページ */
const FETCH = getPageByPath("/go/concurrency/fetch")!;
/** 練習用のサイトの動かし方がある節 */
export const PRACTICE_ID = "practice";
export const PRACTICE_HREF = `${FETCH.path}#${PRACTICE_ID}`;

/** 途中のページから始める人に、先に要るものの場所を示す */
function StartHere({ path, practice }: { path: string; practice: boolean }) {
  const previous = getPreviousPage(path);
  if (!previous || previous.step < SETUP.step) return null;
  return (
    <p className="text-xs leading-relaxed text-muted-foreground">
      このページから始めるときは、
      <PageLink href={SETUP.path}>STEP {SETUP.step}</PageLink>
      のとおりに、Goを入れて<Code>koshin</Code>フォルダを作ります。そこに、
      <PageLink href={`${previous.path}#${ALL_CODE_ID}`}>
        STEP {previous.step}までの全コード
      </PageLink>
      を写します。
      {practice && previous.step >= FETCH.step && (
        <>
          <PageLink href={PRACTICE_HREF}>
            STEP {FETCH.step}の練習用のサイト
          </PageLink>
          も動かしておきます。
        </>
      )}
    </p>
  );
}

/** Goの講座のページの枠 */
export default function GoPage({
  practice = true,
  ...props
}: Omit<ComponentProps<typeof CoursePage>, "startHere"> & {
  /** 練習用のサイトを使うページか。使えるのは、動かし方を説明するSTEPより後だけ */
  practice?: boolean;
}) {
  return (
    <CoursePage
      {...props}
      startHere={<StartHere path={props.path} practice={practice} />}
    />
  );
}
