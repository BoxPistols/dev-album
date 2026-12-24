/** 本屋のサイトの見本で、くり返し使うファイル */

export const ROOT_LAYOUT = `export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
`;

/** 上にリンクの並ぶlayout。linksは[URL, 文字]の並び */
export const navLayout = (links: readonly (readonly [href: string, label: string])[]): string => `import Link from "next/link";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>
        <nav>
${links.map(([href, label]) => `          <Link href="${href}">${label}</Link>`).join("\n")}
        </nav>
        {children}
      </body>
    </html>
  );
}
`;

/** 文だけが違う、短いコードの書き換え。元の文が見つからなければ、見本の書き間違いとして止める */
export function swap(code: string, ...changes: readonly (readonly [from: string, to: string])[]): string {
  return changes.reduce((now, [from, to]) => {
    if (!now.includes(from)) throw new Error(`見本に「${from}」がありません`);
    return now.replace(from, () => to);
  }, code);
}
