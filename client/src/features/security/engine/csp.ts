// Content-Security-Policyの小さな評価器。
// 演習で学習者が書いたCSPを読み、インラインのスクリプトを許可するかを決める。
// 対応するのは演習で扱う範囲（script-src / default-srcと、'unsafe-inline' 'nonce-…'）だけ。
// ハッシュの照合はしない。

export interface CspPolicy {
  directives: Record<string, string[]>;
}

export function parseCsp(header: string): CspPolicy {
  const directives: Record<string, string[]> = {};
  for (const part of header.split(";")) {
    const tokens = part.trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) continue;
    const name = tokens[0].toLowerCase();
    // 同じディレクティブが2回出たら、最初のものだけが有効（仕様どおり）
    if (!(name in directives)) directives[name] = tokens.slice(1);
  }
  return { directives };
}

/** ヘッダー値の中のカンマは複数ポリシーの区切り。それぞれを1つのポリシーとして返す */
export function parseCspList(header: string): CspPolicy[] {
  return header
    .split(",")
    .filter((part) => part.trim() !== "")
    .map(parseCsp);
}

/** script-srcの指定。無ければdefault-srcを使う（仕様どおり）。どちらも無ければ制限しない */
function scriptSources(policy: CspPolicy): string[] | null {
  return (
    policy.directives["script-src"] ?? policy.directives["default-src"] ?? null
  );
}

function hasNonceOrHash(sources: string[]): boolean {
  return sources.some((s) => /^'(nonce-|sha256-|sha384-|sha512-)/i.test(s));
}

/** インラインの<script>を実行してよいか */
export function allowsInlineScript(
  policies: CspPolicy[],
  nonce: string | null,
): boolean {
  return policies.every((policy) => {
    const sources = scriptSources(policy);
    if (sources === null) return true;
    if (nonce && sources.includes(`'nonce-${nonce}'`)) return true;
    // nonceかハッシュがあるとき、'unsafe-inline'は無視される（仕様どおり）
    return sources.includes("'unsafe-inline'") && !hasNonceOrHash(sources);
  });
}

/** onclick="…" のようなイベントハンドラ属性と、javascript: のURLを実行してよいか */
export function allowsInlineHandler(policies: CspPolicy[]): boolean {
  return allowsInlineScript(policies, null);
}
