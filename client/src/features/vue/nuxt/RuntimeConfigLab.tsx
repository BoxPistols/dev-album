import { useId, useState } from "react";
import { Check, Minus } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import LabFrame from "@/features/course/ui/LabFrame";
import InlineCode from "../ui/InlineCode";
import LabMissions from "../ui/LabMissions";
import { parseEnv, resolveConfig } from "./runtime-config";

const FIRST_ENV = "# 名前=値 の形で、1行に1つ";

const EXAMPLES = [
  {
    label: "2つとも書く",
    value:
      "NUXT_API_SECRET=server-only-value\nNUXT_PUBLIC_API_BASE=https://api.example.com",
  },
  { label: "NUXT_を付けずに書く", value: "API_SECRET=server-only-value" },
  { label: "空に戻す", value: FIRST_ENV },
];

/** 環境変数を書くと、runtimeConfigのどの値が変わり、どこから見えるかが分かる */
export default function RuntimeConfigLab() {
  const id = useId();
  const [text, setText] = useState(FIRST_ENV);
  const lines = parseEnv(text);
  const keys = resolveConfig(lines);
  const secret = keys.find(({ isPublic }) => !isPublic)!;
  const open = keys.find(({ isPublic }) => isPublic)!;

  return (
    <LabFrame
      title="模擬: 環境変数は、どの値を変えるか"
      hint="公開先で設定する環境変数を書くと、このページのnuxt.config.tsにある2つの値がどう変わり、ブラウザから見えるかどうかが、その場で出ます。"
    >
      <LabMissions
        missions={[
          {
            id: "secret",
            text: "`NUXT_API_SECRET=abc123`と書く。サーバーの値だけが変わり、ブラウザには届かない",
            done: secret.fromEnv && secret.value !== "",
          },
          {
            id: "public",
            text: "次の行に`NUXT_PUBLIC_API_BASE=https://api.example.com`と書く。`public`の値は、ブラウザからも見える",
            done: open.fromEnv && open.value !== "",
          },
          {
            id: "prefix",
            text: "`API_SECRET=abc123`のように、`NUXT_`を付けずに書く。どの値も変わらない",
            done: lines.some(({ reason }) => reason?.includes("先頭にNUXT_")),
          },
        ]}
      />

      <div className="space-y-2">
        <label htmlFor={id} className="block text-xs text-muted-foreground">
          公開先で設定する環境変数
        </label>
        <textarea
          id={id}
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={4}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          className="block w-full resize-none rounded-xl border border-border bg-card p-3 font-mono text-sm leading-relaxed text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
        <Choices
          label="例を入れる"
          items={EXAMPLES}
          value={text}
          onPick={setText}
        />
      </div>

      <ul className="grid gap-2 sm:grid-cols-2">
        {keys.map(({ path, env, value, fromEnv, isPublic }) => (
          <li
            key={path}
            className="min-w-0 space-y-2 rounded-xl border border-border bg-card p-3 text-sm text-foreground"
          >
            <p>
              <code className="block break-all font-mono font-bold">
                runtimeConfig.{path}
              </code>
              <span className="text-xs text-muted-foreground">
                対応する名前は{" "}
                <code className="break-all font-mono">{env}</code>
              </span>
            </p>
            <dl className="space-y-1">
              {(
                [
                  ["サーバーで読むと", true],
                  ["ブラウザで読むと", isPublic],
                ] as const
              ).map(([label, visible]) => (
                <div key={label}>
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="break-all font-mono">
                    {visible ? JSON.stringify(value) : "undefined（届かない）"}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="flex items-center gap-1.5 text-xs">
              {fromEnv ? (
                <>
                  <Check
                    size={14}
                    aria-hidden="true"
                    className="shrink-0 text-primary"
                  />
                  環境変数の値
                </>
              ) : (
                <>
                  <Minus
                    size={14}
                    aria-hidden="true"
                    className="shrink-0 text-muted-foreground"
                  />
                  nuxt.config.tsに書いた値のまま
                </>
              )}
            </p>
          </li>
        ))}
      </ul>

      <div role="status" className="min-h-20 space-y-1 text-sm text-foreground">
        <p className="text-xs text-muted-foreground">書いた行の読まれ方</p>
        {lines.length === 0 ? (
          <p>まだ、値の行がありません</p>
        ) : (
          <ul className="space-y-1">
            {lines.map(({ name, target, reason }, i) => (
              <li key={i} className="break-words leading-relaxed">
                <code className="break-all font-mono font-bold">{name}</code>:{" "}
                {target ? `runtimeConfig.${target}を変える` : reason}
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        <InlineCode text="模擬です。書いた値はこのページの中だけで使い、どこにも送りません。それでも、本物のキーは書かずに試します。`.env`のファイルが読まれるのは開発中とビルドのときで、公開したサーバーには、公開先の設定から環境変数を渡します。" />
      </p>
    </LabFrame>
  );
}
