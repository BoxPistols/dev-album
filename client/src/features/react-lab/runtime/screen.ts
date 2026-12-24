/** 画面に見えている文字。区切りの要素のあいだには空白を入れる */
export function visibleText(root: Element): string {
  const out: string[] = [];
  const visit = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) out.push(node.nodeValue ?? "");
    if (!(node instanceof Element)) return;
    if (/^(SCRIPT|STYLE|TEMPLATE)$/.test(node.tagName) || node.hasAttribute("hidden")) return;
    const inline = /^(A|B|I|EM|STRONG|SPAN|CODE|SMALL|LABEL)$/.test(node.tagName);
    if (!inline) out.push(" ");
    node.childNodes.forEach(visit);
    if (!inline) out.push(" ");
  };
  visit(root);
  return out.join("").replace(/\s+/g, " ").trim();
}

/** http://localhost:5173の中の道にそろえる。外のサイトならnull */
export function insideUrl(href: string, current: string): string | null {
  const origin = "http://localhost:5173";
  const url = new URL(href, new URL(current, origin));
  return url.origin === origin ? `${url.pathname}${url.search}${url.hash}` : null;
}
