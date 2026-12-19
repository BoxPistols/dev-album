// Content-Security-Policyの小さな評価器。
// 演習で学習者が書いたCSPを読み、スクリプトやフレームを許可するかを決める。
// 対応するのは演習で扱う範囲（script-src / default-src / img-src / connect-src /
// form-action / frame-ancestorsと、'self' 'none' 'unsafe-inline' 'unsafe-eval'
// 'nonce-…' 'strict-dynamic'、ホストとスキームの指定）だけ。ハッシュの照合はしない。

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

function sourcesFor(policy: CspPolicy, directive: string): string[] | null {
  if (directive in policy.directives) return policy.directives[directive];
  if (directive === "frame-ancestors" || directive === "form-action")
    return null;
  return policy.directives["default-src"] ?? null;
}

function matchesHostSource(
  source: string,
  url: URL,
  selfOrigin: string,
): boolean {
  const lower = source.toLowerCase();
  if (lower === "*")
    return url.protocol === "http:" || url.protocol === "https:";
  if (lower === "'self'") return url.origin === selfOrigin;
  if (/^[a-z][a-z0-9+.-]*:$/.test(lower)) return url.protocol === lower;
  const match =
    /^(?:([a-z][a-z0-9+.-]*):\/\/)?([^/:]+)(?::(\d+|\*))?(\/.*)?$/.exec(lower);
  if (!match) return false;
  const [, scheme, host, port, path] = match;
  if (scheme && url.protocol !== `${scheme}:`) return false;
  if (
    !scheme &&
    url.protocol !== "https:" &&
    url.protocol !== new URL(selfOrigin).protocol
  ) {
    return false;
  }
  const hostname = url.hostname.toLowerCase();
  if (host.startsWith("*.")) {
    if (!hostname.endsWith(host.slice(1))) return false;
  } else if (hostname !== host) {
    return false;
  }
  if (port && port !== "*") {
    const actual = url.port || (url.protocol === "https:" ? "443" : "80");
    if (actual !== port) return false;
  }
  if (path && path !== "/" && !url.pathname.startsWith(path)) return false;
  return true;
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
    const sources = sourcesFor(policy, "script-src");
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

/** evalやnew Functionを使ってよいか */
export function allowsEval(policies: CspPolicy[]): boolean {
  return policies.every((policy) => {
    const sources = sourcesFor(policy, "script-src");
    return sources === null || sources.includes("'unsafe-eval'");
  });
}

/** <script src="…"> を読み込んでよいか */
export function allowsScriptUrl(
  policies: CspPolicy[],
  url: string,
  selfOrigin: string,
  nonce: string | null,
): boolean {
  const parsed = new URL(url);
  return policies.every((policy) => {
    const sources = sourcesFor(policy, "script-src");
    if (sources === null) return true;
    if (nonce && sources.includes(`'nonce-${nonce}'`)) return true;
    // 'strict-dynamic'があると、ホストの許可リストと'self'は無視される
    if (sources.includes("'strict-dynamic'")) return false;
    return sources.some((s) => matchesHostSource(s, parsed, selfOrigin));
  });
}

/** 画像・通信先・フォームの送信先などを許可するか */
export function allowsUrl(
  policies: CspPolicy[],
  directive:
    "img-src" | "connect-src" | "form-action" | "frame-src" | "style-src",
  url: string,
  selfOrigin: string,
): boolean {
  const parsed = new URL(url);
  return policies.every((policy) => {
    const sources =
      directive === "frame-src"
        ? (policy.directives["frame-src"] ??
          policy.directives["child-src"] ??
          policy.directives["default-src"] ??
          null)
        : sourcesFor(policy, directive);
    if (sources === null) return true;
    return sources.some((s) => matchesHostSource(s, parsed, selfOrigin));
  });
}

/**
 * このページを、指定した祖先の中にフレームとして表示してよいか。
 * frame-ancestorsとX-Frame-Optionsの両方を見る。frame-ancestorsがあればそちらが優先される
 */
export function allowsFraming(
  policies: CspPolicy[],
  xFrameOptions: string | undefined,
  frameUrl: string,
  ancestorOrigins: string[],
): { allowed: boolean; reason: string } {
  const frameOrigin = new URL(frameUrl).origin;
  const withAncestors = policies.filter(
    (p) => "frame-ancestors" in p.directives,
  );
  if (withAncestors.length > 0) {
    for (const policy of withAncestors) {
      const sources = policy.directives["frame-ancestors"];
      for (const ancestor of ancestorOrigins) {
        const ok = sources.some((s) =>
          matchesHostSource(s, new URL(ancestor), frameOrigin),
        );
        if (!ok) {
          return {
            allowed: false,
            reason: `Content-Security-Policy: frame-ancestors ${sources.join(" ") || "'none'"}`,
          };
        }
      }
    }
    return { allowed: true, reason: "" };
  }
  const xfo = (xFrameOptions ?? "").trim().toUpperCase();
  if (xfo === "DENY")
    return { allowed: false, reason: "X-Frame-Options: DENY" };
  if (xfo === "SAMEORIGIN" && ancestorOrigins.some((a) => a !== frameOrigin)) {
    return { allowed: false, reason: "X-Frame-Options: SAMEORIGIN" };
  }
  return { allowed: true, reason: "" };
}
