import type { VueSample } from "../core/types";

export const setupSample: VueSample = {
  id: "setup",
  title: "インストールの前に、.vueを1つ動かす",
  lead: "この先で作るプロジェクトの中心になる2つのファイルです。`main.ts`が`App.vue`を画面に置きます。`App.vue`を書き換えると、結果がすぐ変わります。",
  files: [
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { ref } from 'vue'

const message = ref('Hello Vue 3')
</script>

<template>
  <h1>{{ message }}</h1>
</template>

<style scoped>
h1 {
  color: #27966a;
}
</style>`,
    },
    {
      name: "main.ts",
      code: `import { createApp } from 'vue'
import App from './App.vue'

createApp(App).mount('#app')`,
    },
  ],
  readOnly: ["main.ts"],
  missions: [
    {
      id: "message",
      text: "`Hello Vue 3`を、好きな言葉に書き換える。見出しが変わる",
      done: ({ healthy, code, first }) =>
        healthy &&
        first.text !== "" &&
        !code["App.vue"].includes("'Hello Vue 3'"),
      solve: [{ edit: "App.vue", find: "'Hello Vue 3'", to: "'こんにちは'" }],
    },
    {
      id: "color",
      text: "`#27966a`を`crimson`などに書き換える。見出しの色が変わる",
      done: ({ healthy, code }) =>
        healthy &&
        /h1\s*\{[^}]*color:\s*[^;\s}]+/.test(code["App.vue"]) &&
        !code["App.vue"].includes("#27966a"),
      solve: [{ edit: "App.vue", find: "#27966a", to: "crimson" }],
    },
    {
      id: "length",
      text: "`<h1>`の下の行に`<p>{{ message.length }}文字</p>`を足す。文字数が出る",
      done: ({ healthy, text }) => healthy && /\d+\s*文字/.test(text),
      solve: [
        {
          edit: "App.vue",
          find: "</h1>",
          to: "</h1>\n  <p>{{ message.length }}文字</p>",
        },
      ],
    },
  ],
  note: "この枠では、ファイルを保存しなくても結果が変わります。手元のプロジェクトでは、保存したときに開発サーバーが画面を更新します。",
};
