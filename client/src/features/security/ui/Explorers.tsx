import { useId, useMemo, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";

// 解説ページで使う、仕組みを手で確かめる小さな部品。模擬サーバーは使わず、仕様の規則だけを再現する

function Verdict({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-sm text-foreground">
      {ok ? (
        <CheckCircle2
          size={16}
          className="mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-300"
          aria-label="はい"
        />
      ) : (
        <XCircle
          size={16}
          className="mt-0.5 shrink-0 text-red-700 dark:text-red-300"
          aria-label="いいえ"
        />
      )}
      <span>{children}</span>
    </p>
  );
}

function Toggle({
  label,
  checked,
  onChange,
  hint,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint: string;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-2">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 accent-[var(--primary)]"
      />
      <label htmlFor={id} className="text-sm text-foreground">
        <span className="font-mono">{label}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </label>
    </div>
  );
}

type SameSiteValue = "Strict" | "Lax" | "None" | "指定なし";

function RadioGroup<T extends string>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  const name = useId();
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-sm font-medium text-foreground mb-1">
        {legend}
      </legend>
      {options.map((o) => (
        <label
          key={o.value}
          className="flex items-center gap-2 text-sm text-foreground"
        >
          <input
            type="radio"
            name={name}
            value={o.value}
            checked={value === o.value}
            onChange={() => onChange(o.value)}
            className="h-4 w-4 accent-[var(--primary)]"
          />
          {o.label}
        </label>
      ))}
    </fieldset>
  );
}

/** Cookieの属性を切り替え、Set-Cookieの行と、それぞれの脅威に効くかを見る */
export function CookieAttributeExplorer() {
  const [httpOnly, setHttpOnly] = useState(false);
  const [secure, setSecure] = useState(false);
  const [hostPrefix, setHostPrefix] = useState(false);
  const [sameSite, setSameSite] = useState<SameSiteValue>("指定なし");

  const effectiveSecure = secure || hostPrefix;
  const header = useMemo(() => {
    const parts = [`${hostPrefix ? "__Host-" : ""}sid=4f9c…`, "Path=/"];
    if (httpOnly) parts.push("HttpOnly");
    if (effectiveSecure) parts.push("Secure");
    if (sameSite !== "指定なし") parts.push(`SameSite=${sameSite}`);
    return `Set-Cookie: ${parts.join("; ")}`;
  }, [httpOnly, effectiveSecure, hostPrefix, sameSite]);

  const noneWithoutSecure = sameSite === "None" && !effectiveSecure;

  return (
    <div className="not-prose rounded-xl border border-border bg-card p-4 space-y-4">
      <p className="text-sm font-semibold text-foreground">
        Cookieの属性を組み合わせる
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Toggle
            label="HttpOnly"
            checked={httpOnly}
            onChange={setHttpOnly}
            hint="JavaScriptから読めなくする"
          />
          <Toggle
            label="Secure"
            checked={effectiveSecure}
            onChange={setSecure}
            disabled={hostPrefix}
            hint={
              hostPrefix
                ? "__Host- 接頭辞では必須（外せない）"
                : "HTTPSの通信でだけ送る"
            }
          />
          <Toggle
            label="__Host- 接頭辞"
            checked={hostPrefix}
            onChange={setHostPrefix}
            hint="Secure必須・Domain禁止・Path=/ をブラウザに強制させる"
          />
        </div>
        <RadioGroup<SameSiteValue>
          legend="SameSite"
          value={sameSite}
          onChange={setSameSite}
          options={[
            {
              value: "指定なし",
              label: "指定なし（ブラウザによって扱いが違う）",
            },
            { value: "Strict", label: "Strict" },
            { value: "Lax", label: "Lax" },
            { value: "None", label: "None" },
          ]}
        />
      </div>
      <pre className="rounded-lg bg-muted px-3 py-2 text-xs font-mono text-foreground overflow-x-auto">
        {header}
      </pre>
      {noneWithoutSecure && (
        <p className="text-xs text-foreground">
          SameSite=NoneはSecureと組み合わせる必要があります。多くのブラウザは、Secureのない
          SameSite=NoneのCookieを保存しません。
        </p>
      )}
      <div className="space-y-1.5">
        <Verdict ok={httpOnly}>
          XSSが起きても、スクリプトがdocument.cookie
          からセッションIDを読み出せない
        </Verdict>
        <Verdict ok={effectiveSecure}>
          暗号化されていないHTTPの通信に、セッションIDが載らない
        </Verdict>
        <Verdict ok={sameSite === "Strict" || sameSite === "Lax"}>
          別のサイトのフォームからPOSTされたとき、Cookieが付かない（CSRFの多層防御）
        </Verdict>
        <Verdict ok={hostPrefix}>
          サブドメインのページが、同じ名前のCookieを上書きできない（セッション固定の多層防御）
        </Verdict>
      </div>
      <p className="text-xs text-muted-foreground">
        HttpOnlyは読み出しを防ぐだけで、XSSのスクリプトがそのページから送るリクエストにはCookieが付きます。どの属性も、XSSやCSRFの根本の対策の代わりにはなりません。
      </p>
    </div>
  );
}

type RequestCase =
  "same-site-link" | "cross-link" | "cross-post" | "cross-img" | "cross-fetch";

const REQUEST_CASES: {
  value: RequestCase;
  label: string;
  topLevel: boolean;
  safe: boolean;
  crossSite: boolean;
}[] = [
  {
    value: "same-site-link",
    label: "shop.exampleのページ内のリンクを押す",
    topLevel: true,
    safe: true,
    crossSite: false,
  },
  {
    value: "cross-link",
    label: "evil.exampleのリンクからshop.exampleを開く（GET）",
    topLevel: true,
    safe: true,
    crossSite: true,
  },
  {
    value: "cross-post",
    label: "evil.exampleのフォームがshop.exampleへPOSTする",
    topLevel: true,
    safe: false,
    crossSite: true,
  },
  {
    value: "cross-img",
    label: "evil.exampleの <img> がshop.exampleの画像を読む",
    topLevel: false,
    safe: true,
    crossSite: true,
  },
  {
    value: "cross-fetch",
    label: "evil.exampleのスクリプトがcredentials: 'include' でfetchする",
    topLevel: false,
    safe: true,
    crossSite: true,
  },
];

/** SameSiteの値と、リクエストの種類の組み合わせで、Cookieが付くかを確かめる */
export function SameSiteMatrix() {
  const [sameSite, setSameSite] = useState<SameSiteValue>("Lax");
  const [request, setRequest] = useState<RequestCase>("cross-post");
  const c = REQUEST_CASES.find((r) => r.value === request)!;

  let sent: boolean;
  let reason: string;
  if (!c.crossSite) {
    sent = true;
    reason =
      "同じサイトからのリクエストなので、SameSiteの値にかかわらずCookieが付く";
  } else if (sameSite === "None") {
    sent = true;
    reason =
      "SameSite=Noneは、別のサイトからのリクエストにもCookieを付ける（Secureが必要）";
  } else if (sameSite === "Strict") {
    sent = false;
    reason =
      "Strictは、別のサイトが起点のリクエストには一切Cookieを付けない。リンクから来た場合も、最初の1回はログアウトした状態に見える";
  } else if (c.topLevel && c.safe) {
    sent = true;
    reason =
      "Laxは、別のサイトからでも、アドレスバーが変わるトップレベルの遷移で、安全なメソッド（GETなど）のときだけCookieを付ける";
  } else if (sameSite === "指定なし" && c.topLevel && !c.safe) {
    sent = false;
    reason =
      "既定でLaxとして扱うブラウザでは付かない。ただし、Cookieが設定されてから2分以内のPOSTには付ける例外（Lax+POST）を持つブラウザがあり、既定のLaxを扱わないブラウザでは付く";
  } else if (sameSite === "指定なし") {
    sent = false;
    reason =
      "既定でLaxとして扱うブラウザでは付かない。既定のLaxを扱わないブラウザでは付く。指定なしの扱いはブラウザによって違うので、SameSiteは必ず明示する";
  } else {
    sent = false;
    reason = c.topLevel
      ? "Laxは、別のサイトからのPOSTにはCookieを付けない"
      : "Laxは、画像の読み込みやfetchのようなトップレベルでないリクエストには、別のサイトからならCookieを付けない";
  }

  return (
    <div className="not-prose rounded-xl border border-border bg-card p-4 space-y-4">
      <p className="text-sm font-semibold text-foreground">
        別のサイトからのリクエストに、Cookieは付くか
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <RadioGroup<SameSiteValue>
          legend="shop.exampleのセッションCookieのSameSite"
          value={sameSite}
          onChange={setSameSite}
          options={[
            { value: "Strict", label: "Strict" },
            { value: "Lax", label: "Lax" },
            { value: "None", label: "None（Secureあり）" },
            { value: "指定なし", label: "指定なし" },
          ]}
        />
        <RadioGroup<RequestCase>
          legend="リクエストの種類"
          value={request}
          onChange={setRequest}
          options={REQUEST_CASES.map((r) => ({
            value: r.value,
            label: r.label,
          }))}
        />
      </div>
      <div
        className="rounded-lg border border-border bg-background p-3 space-y-1"
        aria-live="polite"
      >
        <Verdict ok={sent}>
          {sent ? "Cookieが付く" : "Cookieは付かない"}
        </Verdict>
        <p className="text-xs text-muted-foreground pl-6">{reason}</p>
      </div>
      <p className="text-xs text-muted-foreground">
        ここでの「サイト」は、登録可能ドメイン（shop.example）とスキームで判定します。a.shop.example
        とb.shop.exampleは別のオリジンですが、同じサイトです。
      </p>
    </div>
  );
}
