import type { ComponentProps } from "react";
import type Original from "@/features/go/ui/FinishedApp";
import AppFrame from "@/features/course/ui/AppFrame";

// 書き出しでは画面を触れないので、何が出る画面かを足す
export default function FinishedApp(props: ComponentProps<typeof Original>) {
  return (
    <>
      <AppFrame src="/apps/koshin/index.html" {...props} />
      <p>
        まだ読んでいない新しい記事、お気に入りのサイトの一覧、読めなかったサイトの理由が出る画面です。
      </p>
    </>
  );
}
