/** GoのfullURLと同じく、フィードのURLをもとに、記事のURLを開ける形にする */
export function fullUrl(base: string, link: string): string {
  if (link === "") return "";
  try {
    const { protocol, href } = new URL(link, base);
    return protocol === "http:" || protocol === "https:" ? href : "";
  } catch {
    return "";
  }
}
