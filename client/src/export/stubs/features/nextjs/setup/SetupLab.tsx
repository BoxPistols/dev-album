import { SETUP_MISSIONS } from "@/features/nextjs/setup/missions";
import { roleOf } from "@/features/nextjs/setup/roles";
import { DEFAULTS, filesFor, QUESTIONS } from "@/features/nextjs/setup/scaffold";
import recorded from "@/features/nextjs/setup/scaffold.json";
import { Tasks, withCode } from "@/export/stub-parts";

// 答えを選ぶ操作は書き出せないので、質問の一覧と、おすすめの既定でできるファイルの役割を残す
export default function SetupLab() {
  return (
    <section>
      <p>
        <strong>質問に答えて、できるファイルを見る枠（create-next-app {recorded.version}）</strong>
      </p>
      <Tasks missions={SETUP_MISSIONS} />
      <p>質問と、おすすめの既定の答え（本物でおすすめの既定を選ぶと、報告の下書きもYesになり、<code>next.config.ts</code>に<code>{"experimental: { agentFeedback: true }"}</code>が加わります）:</p>
      <ul>
        {QUESTIONS.map(({ id, asked, options }) => (
          <li key={id}>
            {withCode(asked)}: {options.find(({ value }) => value === DEFAULTS[id])?.label}
          </li>
        ))}
      </ul>
      <p>その答えでできるファイル:</p>
      <ul>
        {Object.keys(filesFor(DEFAULTS, recorded)).map((path) => (
          <li key={path}>
            <code>{path}</code>: {withCode(roleOf(path))}
          </li>
        ))}
      </ul>
    </section>
  );
}
