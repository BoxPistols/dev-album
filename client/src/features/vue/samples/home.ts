import type { VueSample } from "../core/types";

export const homeSample: VueSample = {
  id: "home",
  title: "はじめてのVue",
  lead: "左のコードを書き換えると、右の結果がすぐ変わります。1つのファイルに、動き（`<script setup>`）・見た目（`<template>`）・色や余白（`<style scoped>`）を書きます。",
  files: [
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { ref } from 'vue'

const title = 'はじめてのVue'
const likes = ref(0)
</script>

<template>
  <article class="card">
    <h2>{{ title }}</h2>
    <p>いいね: {{ likes }}</p>
    <button @click="likes++">いいねする</button>
  </article>
</template>

<style scoped>
.card {
  padding: 16px;
  border: 2px solid #42b883;
  border-radius: 12px;
}
</style>`,
    },
  ],
  missions: [
    {
      id: "press",
      text: "「いいねする」を押す。数字だけが変わる",
      done: ({ clicks, text }) => clicks > 0 && /いいね: [1-9]/.test(text),
      solve: [{ click: "いいねする" }],
    },
    {
      id: "title",
      text: "`title`の`はじめてのVue`を、好きな言葉に書き換える。見出しが変わる",
      done: ({ healthy, code, first }) =>
        healthy &&
        first.text !== "" &&
        !code["App.vue"].includes("'はじめてのVue'"),
      solve: [{ edit: "App.vue", find: "'はじめてのVue'", to: "'新しい題'" }],
    },
    {
      id: "step",
      text: "`likes++`を`likes += 10`に書き換えてから押す。1回で10増える",
      done: ({ healthy, clicks, text }) =>
        healthy &&
        clicks > 0 &&
        Number(text.match(/いいね: (\d+)/)?.[1] ?? 0) > clicks,
      solve: [
        { edit: "App.vue", find: "likes++", to: "likes += 10" },
        { click: "いいねする" },
      ],
    },
  ],
  note: "型の注釈（TypeScript）も書けます。ただしこの枠は型の間違いを調べません。実際の開発では、エディタと`vue-tsc`が調べます。",
};
