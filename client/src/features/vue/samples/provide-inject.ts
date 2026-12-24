import type { VueExercise, VueSample } from "../core/types";

const LAYOUT = `<script setup lang="ts">
import GrandChild from './GrandChild.vue'
// テーマのことは、何も書いていない
</script>

<template>
  <section class="frame">
    <p>間にはさまる部品</p>
    <GrandChild />
  </section>
</template>

<style scoped>
.frame {
  padding: 12px 16px;
  border: 2px dashed #42b883;
}
</style>`;

export const provideInjectSample: VueSample = {
  id: "provide-inject",
  title: "間の部品を通さずに、孫へ届ける",
  lead: "`App.vue`が`provide`した値を、`Layout.vue`を飛ばして`GrandChild.vue`が`inject`で受け取ります。",
  files: [
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { provide, ref } from 'vue'
import Layout from './Layout.vue'

const theme = ref('明るい')

function toggle() {
  theme.value = theme.value === '明るい' ? '暗い' : '明るい'
}

provide('theme', theme)
</script>

<template>
  <button @click="toggle">テーマを替える</button>
  <p>親のテーマ: {{ theme }}</p>
  <Layout />
</template>`,
    },
    { name: "Layout.vue", code: LAYOUT },
    {
      name: "GrandChild.vue",
      code: `<script setup lang="ts">
import { inject } from 'vue'

const theme = inject('theme')
</script>

<template>
  <p>孫に届いたテーマ: {{ theme }}</p>
</template>`,
    },
  ],
  missions: [
    {
      id: "toggle",
      text: "「テーマを替える」を押す。間の`Layout.vue`には何も書いていないのに、孫の表示も変わる",
      done: ({ text }) => text.includes("孫に届いたテーマ: 暗い"),
      solve: [{ click: "テーマを替える" }],
    },
    {
      id: "key",
      text: "`GrandChild.vue`の`inject('theme')`を`inject('color')`に変える。合う`provide`が無いという注意が出る",
      done: ({ seenProblems }) =>
        seenProblems.some((title) => title.includes("合うprovideがありません")),
      solve: [
        {
          edit: "GrandChild.vue",
          find: "inject('theme')",
          to: "inject('color')",
        },
      ],
    },
    {
      id: "snapshot",
      text: "`App.vue`の`provide('theme', theme)`を`provide('theme', theme.value)`に変えて押す。その時点の値だけが渡り、孫の表示は変わらない",
      done: ({ healthy, code, text }) =>
        healthy &&
        /provide\('theme',\s*theme\.value\)/.test(code["App.vue"]) &&
        text.includes("親のテーマ: 暗い") &&
        text.includes("孫に届いたテーマ: 明るい"),
      solve: [
        {
          edit: "App.vue",
          find: "provide('theme', theme)",
          to: "provide('theme', theme.value)",
        },
        { click: "テーマを替える" },
      ],
    },
  ],
};

export const provideInjectExercise: VueExercise = {
  id: "provide-inject-blank",
  title: "文字の大きさを、離れた部品へ",
  description:
    "親が持つ文字の大きさを、孫の`Article.vue`が受け取ります。渡す側・受け取る側と、既定値を`___`に書きます。",
  files: [
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { provide, ref } from 'vue'
import Page from './Page.vue'

const size = ref(16)

___('fontSize', size)
</script>

<template>
  <button @click="size += 4">文字を大きく</button>
  <Page />
</template>`,
    },
    {
      name: "Article.vue",
      code: `<script setup lang="ts">
import { inject, ref } from 'vue'

// 2つ目の引数は、親が渡さなかったときの既定値
const size = ___('___', ref(16))
</script>

<template>
  <p :style="{ fontSize: size + 'px' }">本文は{{ size }}pxです</p>
</template>`,
    },
    {
      name: "Page.vue",
      code: `<script setup lang="ts">
import Article from './Article.vue'
</script>

<template>
  <main>
    <Article />
  </main>
</template>`,
    },
  ],
  answer: {
    "App.vue": `<script setup lang="ts">
import { provide, ref } from 'vue'
import Page from './Page.vue'

const size = ref(16)

provide('fontSize', size)
</script>

<template>
  <button @click="size += 4">文字を大きく</button>
  <Page />
</template>`,
    "Article.vue": `<script setup lang="ts">
import { inject, ref } from 'vue'

// 2つ目の引数は、親が渡さなかったときの既定値
const size = inject('fontSize', ref(16))
</script>

<template>
  <p :style="{ fontSize: size + 'px' }">本文は{{ size }}pxです</p>
</template>`,
  },
  hints: [
    "親が使うのは、名前（キー）と値を渡す関数",
    "孫が使うのは、同じ名前で受け取る関数",
    "名前は、親が書いた`fontSize`とそろえる",
  ],
  checks: [
    { name: "はじめは16px", steps: [{ see: "本文は16pxです" }] },
    {
      name: "親のボタンを押すと、孫の文字が20pxになる",
      steps: [
        { click: "文字を大きく" },
        { see: "本文は20pxです" },
        { style: "css=main p", property: "font-size", is: "20px" },
      ],
    },
  ],
};
