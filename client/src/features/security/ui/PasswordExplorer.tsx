import { useDeferredValue, useMemo, useState } from "react";
import { sha256Hex } from "../engine/sha256";

// パスワードの保存方法を比べる部品。SHA-256の反復はストレッチングの考え方を見せるための例で、
// 実際の保存にはArgon2idなどのパスワード用の関数を使う（ページの本文で説明する）

const USERS = [
  { name: "alice", password: "sunflower2024", salt: "9c1e4a77d2b05f38" },
  { name: "carol", password: "sunflower2024", salt: "3fa80d6b19e4c752" },
  { name: "dave", password: "Kx7#mQ2!vRp9wL", salt: "e2d74b0a6c913f58" },
];

type Mode = "plain" | "hash" | "salted" | "stretched";

const MODES: { value: Mode; label: string }[] = [
  { value: "plain", label: "平文" },
  { value: "hash", label: "SHA-256（ソルトなし）" },
  { value: "salted", label: "ソルト + SHA-256" },
  { value: "stretched", label: "ソルト + SHA-256を繰り返す" },
];

function stretch(salt: string, password: string, rounds: number): string {
  let h = sha256Hex(salt + password);
  for (let i = 1; i < rounds; i++) h = sha256Hex(h + password);
  return h;
}

export default function PasswordExplorer() {
  const [mode, setMode] = useState<Mode>("plain");
  const [rounds, setRounds] = useState(1000);
  // スライダーを動かしている間は前の結果を見せ、重い計算で操作が止まらないようにする
  const deferredRounds = useDeferredValue(rounds);
  const rows = useMemo(() => {
    const rounds = deferredRounds;
    const started = performance.now();
    const stored = USERS.map((u) => {
      switch (mode) {
        case "plain":
          return u.password;
        case "hash":
          return sha256Hex(u.password);
        case "salted":
          return `${u.salt}$${sha256Hex(u.salt + u.password)}`;
        case "stretched":
          return `${rounds}$${u.salt}$${stretch(u.salt, u.password, rounds)}`;
      }
    });
    return { stored, ms: (performance.now() - started) / USERS.length };
  }, [mode, deferredRounds]);

  const sameVisible = rows.stored[0] === rows.stored[1];

  return (
    <div className="not-prose rounded-xl border border-border bg-card p-4 space-y-4">
      <p className="text-sm font-semibold text-foreground">
        データベースに残る値を比べる
      </p>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">保存の方法</legend>
        {MODES.map((m) => (
          <button
            key={m.value}
            type="button"
            aria-pressed={mode === m.value}
            onClick={() => setMode(m.value)}
            className={`rounded-md border px-3 py-1.5 text-sm transition-colors duration-150 ${
              mode === m.value
                ? "border-primary bg-primary/10 text-primary font-medium"
                : "border-border bg-background text-foreground hover:border-primary"
            }`}
          >
            {m.label}
          </button>
        ))}
      </fieldset>
      {mode === "stretched" && (
        <label className="block text-sm text-foreground space-y-1">
          <span>繰り返す回数: {rounds.toLocaleString()}回</span>
          <input
            type="range"
            min={1}
            max={20000}
            step={1}
            value={rounds}
            onChange={(e) => setRounds(Number(e.target.value))}
            className="w-full accent-[var(--primary)]"
          />
        </label>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-xs border border-border">
          <thead>
            <tr>
              <th
                scope="col"
                className="text-left px-3 py-2 bg-muted text-foreground border-b border-border"
              >
                会員
              </th>
              <th
                scope="col"
                className="text-left px-3 py-2 bg-muted text-foreground border-b border-border"
              >
                保存される値
              </th>
            </tr>
          </thead>
          <tbody>
            {USERS.map((u, i) => (
              <tr key={u.name}>
                <td className="px-3 py-2 border-b border-border text-foreground">
                  {u.name}
                </td>
                <td className="px-3 py-2 border-b border-border font-mono text-foreground break-all">
                  {rows.stored[i]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-1 text-sm text-foreground" aria-live="polite">
        <li>
          {mode === "plain"
            ? "表が漏れた時点で、すべてのパスワードがそのまま読める。"
            : "表からパスワードを直接は読めない。ただし攻撃者は、候補の文字列を同じ方法で計算して照合できる。"}
        </li>
        <li>
          {sameVisible
            ? "aliceとcarolの値が同じ。同じパスワードの会員がいることが分かり、1回の照合で両方が割れる。よく使われるパスワードの計算済みの表（レインボーテーブル）も使える。"
            : "aliceとcarolは同じパスワードだが、ソルトが違うので値も違う。会員ごとに計算し直す必要がある。"}
        </li>
        {mode === "stretched" && (
          <li>
            このブラウザでは1人あたり約{rows.ms.toFixed(1)}
            ミリ秒かかった。正規のログインでは1回で済むが、候補を総当たりする側はこの時間が候補の数だけ掛かる。
          </li>
        )}
      </ul>
    </div>
  );
}
