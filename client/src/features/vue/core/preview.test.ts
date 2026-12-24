import { describe, expect, it } from "vitest";
import { runFiles, vendoredCompiler } from "../testing/harness";
import { compileApp } from "./compile";
import type { Problem, VueFile } from "./types";

const app = (code: string): VueFile[] => [{ name: "App.vue", code }];

const compileProblemOf = (files: VueFile[]): Problem => {
  const result = compileApp(files, vendoredCompiler());
  if (result.ok) throw new Error("変換できてしまった");
  return result.problem;
};

const COUNTER = `<script setup lang="ts">
import { ref } from 'vue'
const count = ref<number>(0)
</script>

<template>
  <button @click="count++">押した回数: {{ count }}</button>
</template>

<style scoped>
button { color: green; }
</style>`;

describe("プレビューの枠", () => {
  it("<script setup>・template・scopedを変換して描き、押すと変わる", async () => {
    const run = await runFiles(app(COUNTER));
    expect(run.mounted).toBe(true);
    expect(run.first.text).toBe("押した回数: 0");
    expect(run.first.html).toMatch(/data-v-[0-9a-f]{8}/);
    await run.act({ click: "押した回数", times: 2 });
    expect(run.latest()).toMatchObject({ text: "押した回数: 2", clicks: 2 });
    expect(run.problems).toEqual([]);
    run.close();
  });

  it("部品とコンポーザブルを、別のファイルから読み込む", async () => {
    const run = await runFiles([
      {
        name: "App.vue",
        code: `<script setup lang="ts">
import Hello from './components/Hello.vue'
import { useName } from '@/composables/useName'
const { name } = useName()
</script>
<template><Hello :to="name" /></template>`,
      },
      {
        name: "Hello.vue",
        code: `<script setup lang="ts">
defineProps<{ to: string }>()
</script>
<template><p>こんにちは、{{ to }}さん</p></template>`,
      },
      {
        name: "useName.ts",
        code: `import { ref } from 'vue'
export function useName() {
  const name = ref<string>('Aoi')
  return { name }
}`,
      },
    ]);
    expect(run.first.text).toBe("こんにちは、Aoiさん");
    run.close();
  });

  it("実行中の間違いを、書いたファイルの行で知らせる", async () => {
    const run = await runFiles(
      app(`<script setup lang="ts">
import { ref } from 'vue'
const user = ref<{ name: string } | null>(null)
function show() {
  console.log('押した')
  alert(user.value!.name)
}
</script>
<template><button @click="show">見る</button></template>`),
    );
    expect(run.mounted).toBe(true);
    await run.act({ click: "見る" });
    expect(run.logs).toContain("押した");
    expect(run.problems[0]).toMatchObject({
      kind: "runtime",
      file: "App.vue",
      line: 6,
    });
    expect(run.problems[0].title).toContain("name");
    run.close();
  });

  it("描く途中で止まったら、描けたとは知らせない", async () => {
    const run = await runFiles(
      app(`<script setup lang="ts">
const user = null as unknown as { name: string }
</script>
<template>
  <p>{{ user.name }}</p>
</template>`),
    );
    expect(run.mounted).toBe(false);
    expect(run.problems[0]).toMatchObject({ kind: "runtime", line: 5 });
    run.close();
  });

  it("scriptに無い名前は、使っているtemplateの行を添えて注意を出す", async () => {
    const run = await runFiles(
      app(`<script setup lang="ts">
const message = 'a'
</script>
<template>
  <p>{{ mesage }}</p>
</template>`),
    );
    expect(run.problems[0]).toMatchObject({ kind: "warning", line: 5 });
    expect(run.problems[0].title).toContain("mesage");
    run.close();
  });

  it("枠の外へのリンクは移らずに、行き先だけを知らせる", async () => {
    const run = await runFiles(
      app(`<template><a href="https://example.com/">外へ</a></template>`),
    );
    await run.act({ click: "外へ" });
    expect(run.links).toEqual(["https://example.com/"]);
    run.close();
  });

  it("答え合わせは、項目ごとにはじめの状態から確かめる", async () => {
    const run = await runFiles(app(COUNTER), {
      checks: [
        {
          name: "1回押すと1",
          steps: [{ click: "押した回数" }, { see: "押した回数: 1" }],
        },
        { name: "はじめは0", steps: [{ see: "押した回数: 0" }] },
        { name: "合わない例", steps: [{ see: "押した回数: 9" }] },
        { name: "無いボタン", steps: [{ click: "リセット" }] },
      ],
    });
    expect(run.results.map(({ ok }) => ok)).toEqual([true, true, false, false]);
    expect(run.results[2].detail).toContain("押した回数: 0");
    run.close();
  });
});

describe("変換の間違いの場所", () => {
  it.each<[string, string, number, string]>([
    [
      "閉じ忘れたタグ",
      `<template>\n  <div>\n    <p>a\n  </div>\n</template>`,
      3,
      "閉じるタグ",
    ],
    [
      "scriptの構文",
      `<script setup lang="ts">\nimport { ref } from 'vue'\nconst count = ref(0\n</script>\n<template><p>a</p></template>`,
      3,
      "書き方",
    ],
    [
      "templateの式",
      `<template>\n  <p>a</p>\n  <p>{{ 1 + }}</p>\n</template>`,
      3,
      "式",
    ],
    [
      "v-elseの位置",
      `<script setup lang="ts">\nconst a = 1\n</script>\n<template>\n  <p v-else>{{ a }}</p>\n</template>`,
      5,
      "v-else",
    ],
    [
      "2回の宣言",
      `<script setup lang="ts">\nconst a = 1\nconst a = 2\n</script>\n<template><p>{{ a }}</p></template>`,
      3,
      "2回",
    ],
    [
      "無いファイル",
      `<script setup lang="ts">\nimport A from './A.vue'\n</script>\n<template><A /></template>`,
      2,
      "./A.vue",
    ],
    [
      "使えないパッケージ",
      `<script setup lang="ts">\nimport axios from 'axios'\n</script>\n<template><p>a</p></template>`,
      2,
      "axios",
    ],
  ])("%s", (_, code, line, title) => {
    const problem = compileProblemOf(app(code));
    expect(problem).toMatchObject({ kind: "compile", file: "App.vue", line });
    expect(problem.title).toContain(title);
  });

  it(".tsの構文の間違いも、行を示す", () => {
    const problem = compileProblemOf([
      { name: "App.vue", code: "<template><p>a</p></template>" },
      { name: "useA.ts", code: "export const a = 1\nexport const b = (" },
    ]);
    expect(problem).toMatchObject({
      kind: "compile",
      file: "useA.ts",
      line: 2,
    });
  });
});
