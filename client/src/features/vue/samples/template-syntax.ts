import type { VueExercise, VueSample } from "../core/types";

export const templateSyntaxSample: VueSample = {
  id: "template-syntax",
  title: "ディレクティブで、一覧を動かす",
  lead: "`v-model`・`v-if`・`v-for`・`:class`・`@click`が1つずつ入った、作業の一覧です。触ってから、`v-`で始まる所を書き換えます。",
  files: [
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { ref } from 'vue'

const memo = ref('')
const isOpen = ref(true)
const tasks = ref([
  { id: 1, name: 'ロゴ', done: true },
  { id: 2, name: 'バナー', done: false },
  { id: 3, name: 'アイコン', done: false },
])
</script>

<template>
  <label>メモ <input v-model="memo" /></label>
  <p>入力中: {{ memo || 'まだ空' }}</p>

  <button @click="isOpen = !isOpen">
    {{ isOpen ? '一覧を閉じる' : '一覧を開く' }}
  </button>
  <ul v-if="isOpen">
    <li v-for="task in tasks" :key="task.id" :class="{ done: task.done }">
      <label><input v-model="task.done" type="checkbox" />{{ task.name }}</label>
    </li>
  </ul>
</template>

<style scoped>
.done {
  text-decoration: line-through;
}
</style>`,
    },
  ],
  missions: [
    {
      id: "model",
      text: "メモの欄に文字を打つ。`v-model`が、入力と`memo`をつないでいる",
      done: ({ text, inputs }) =>
        inputs > 0 && !text.includes("入力中: まだ空"),
      solve: [{ type: "css=input", text: "色を直す" }],
    },
    {
      id: "if",
      text: "「一覧を閉じる」を押し、結果の「HTML」を見る。`v-if`は`<ul>`ごと外す",
      done: ({ clicks, html }) => clicks > 0 && !html.includes("<ul"),
      solve: [{ click: "一覧を閉じる" }],
    },
    {
      id: "show",
      text: "`v-if`を`v-show`に変えて、もう一度閉じる。HTMLには`<ul>`が残り、`display: none`が付く",
      done: ({ html }) => /<ul[^>]*display:\s*none/.test(html),
      solve: [
        { edit: "App.vue", find: "v-if", to: "v-show" },
        { click: "一覧を閉じる" },
      ],
    },
    {
      id: "for",
      text: "`tasks`に`{ id: 4, name: 'ボタン', done: false },`を足す。`v-for`が、行を1つ増やす",
      done: ({ healthy, first }) =>
        healthy && (first.html.match(/<li/g)?.length ?? 0) >= 4,
      solve: [
        {
          edit: "App.vue",
          find: "name: 'アイコン', done: false },",
          to: "name: 'アイコン', done: false },\n  { id: 4, name: 'ボタン', done: false },",
        },
      ],
    },
  ],
};

export const templateSyntaxExercise: VueExercise = {
  id: "template-syntax-blank",
  title: "空欄に入るディレクティブ",
  description:
    "残りの作業を1つずつ片付ける画面です。`___`を、繰り返し・条件・クリックのディレクティブに書き換えます。",
  files: [
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { ref } from 'vue'

const tasks = ref(['見出しを直す', '画像を差し替える'])
</script>

<template>
  <ul>
    <li ___="task in tasks" :key="task">{{ task }}</li>
  </ul>
  <p ___="tasks.length === 0">すべて終わり</p>
  <button ___="tasks.shift()">先頭を片付ける</button>
</template>`,
    },
  ],
  answer: {
    "App.vue": `<script setup lang="ts">
import { ref } from 'vue'

const tasks = ref(['見出しを直す', '画像を差し替える'])
</script>

<template>
  <ul>
    <li v-for="task in tasks" :key="task">{{ task }}</li>
  </ul>
  <p v-if="tasks.length === 0">すべて終わり</p>
  <button @click="tasks.shift()">先頭を片付ける</button>
</template>`,
  },
  hints: [
    "`task in tasks`の形で書くのは、配列を繰り返すディレクティブ",
    "条件が真のときだけ出すディレクティブ。`v-show`でも、見た目は同じになる",
    "イベントは`v-on:click`。`@`で始まる短い書き方もある",
  ],
  checks: [
    {
      name: "はじめは2行並び、「すべて終わり」は出ない",
      steps: [{ count: "li", is: 2 }, { notSee: "すべて終わり" }],
    },
    {
      name: "1回押すと、先頭の行だけが消える",
      steps: [
        { click: "先頭を片付ける" },
        { count: "li", is: 1 },
        { see: "画像を差し替える" },
      ],
    },
    {
      name: "2回押すと、「すべて終わり」が出る",
      steps: [{ click: "先頭を片付ける", times: 2 }, { see: "すべて終わり" }],
    },
  ],
};
