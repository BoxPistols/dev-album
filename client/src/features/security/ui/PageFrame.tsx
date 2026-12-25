import { useLayoutEffect, useRef, useState } from "react";

/**
 * 模擬サーバーの応答を見せる枠。中身が変わったら新しいiframeを作り、読み込めてから前のiframeと入れ替える。
 * allow-same-originの無いiframeは、srcdocを書き換えるたびにブラウザの履歴が増え、「戻る」を余分に押すことになるため
 */
export default function PageFrame({
  html,
  title,
}: {
  html: string;
  /** 読み上げで、どの枠かを伝える名前 */
  title: string;
}) {
  /** いま見せている中身。次の中身を読み込む間は、前の中身のまま */
  const [shown, setShown] = useState(html);
  const shownFrame = useRef<HTMLIFrameElement>(null);
  const hadFocus = useRef(false);

  const show = (page: string) => {
    hadFocus.current =
      shownFrame.current !== null &&
      document.activeElement === shownFrame.current;
    setShown(page);
  };

  // 前の枠にフォーカスがあったら、入れ替えた枠へ移す（前の枠が消えると、ページの先頭に戻ってしまうため）
  useLayoutEffect(() => {
    if (hadFocus.current) shownFrame.current?.focus({ preventScroll: true });
    hadFocus.current = false;
  }, [shown]);

  return (
    <div className="relative h-72 bg-background">
      {(shown === html ? [html] : [shown, html]).map((page) => (
        <iframe
          key={page}
          ref={page === shown ? shownFrame : undefined}
          title={page === shown ? title : `準備中: ${title}`}
          sandbox=""
          srcDoc={page}
          onLoad={() => show(page)}
          // 裏で読み込んでいる枠は、読み上げとTabの対象から外す
          aria-hidden={page !== shown || undefined}
          tabIndex={page === shown ? undefined : -1}
          className={`absolute inset-0 block h-full w-full ${page === shown ? "" : "invisible"}`}
        />
      ))}
    </div>
  );
}
