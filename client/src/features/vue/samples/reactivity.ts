import type { VueExercise, VueSample } from "../core/types";

export const reactivitySample: VueSample = {
  id: "reactivity",
  title: "refとreactiveを、つなげて、切ってみる",
  lead: "値を変えると画面が追いつく仕組みです。わざと`.value`を外したり、分割代入したりして、どこでつながりが切れるかを確かめます。",
  files: [
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { reactive, ref, toRefs } from 'vue'

const count = ref(0)
const form = reactive({ name: 'Aoi' })

function increment() {
  count.value++
}

function rename() {
  form.name = form.name === 'Aoi' ? 'Ren' : 'Aoi'
}
</script>

<template>
  <p>カウント: {{ count }}</p>
  <button @click="increment">1つ増やす</button>

  <p>名前: {{ form.name }}</p>
  <button @click="rename">名前を替える</button>
</template>`,
    },
  ],
  missions: [
    {
      id: "count",
      text: "「1つ増やす」を押す。`count.value`を書き換えると、画面も変わる",
      done: ({ text }) => /カウント: [1-9]/.test(text),
      solve: [{ click: "1つ増やす" }],
    },
    {
      id: "value",
      text: "`count.value++`の`.value`を消して、「1つ増やす」を押す。止まった行と理由が、下に出る",
      done: ({ seenProblems }) =>
        seenProblems.some((title) => title.startsWith("constで宣言した名前")),
      solve: [
        { edit: "App.vue", find: "count.value++", to: "count++" },
        { click: "1つ増やす" },
      ],
    },
    {
      id: "destructure",
      text: "`form`の下の行に`const { name } = form`を足し、`{{ form.name }}`を`{{ name }}`に変える。名前を替えても、画面は`Aoi`のまま",
      done: ({ healthy, code, clicks, text }) =>
        healthy &&
        clicks > 0 &&
        /const\s*\{\s*name\s*\}\s*=\s*form\b/.test(code["App.vue"]) &&
        /\{\{\s*name\s*\}\}/.test(code["App.vue"]) &&
        text.includes("名前: Aoi"),
      solve: [
        {
          edit: "App.vue",
          find: "const form = reactive({ name: 'Aoi' })",
          to: "const form = reactive({ name: 'Aoi' })\nconst { name } = form",
        },
        { edit: "App.vue", find: "{{ form.name }}", to: "{{ name }}" },
        { click: "名前を替える" },
      ],
    },
    {
      id: "to-refs",
      text: "続けて`= form`を`= toRefs(form)`に変える。分割代入しても、画面が追いつく",
      done: ({ healthy, code, text }) =>
        healthy &&
        /const\s*\{\s*name\s*\}\s*=\s*toRefs\(form\)/.test(code["App.vue"]) &&
        text.includes("名前: Ren"),
      solve: [
        {
          edit: "App.vue",
          find: "const form = reactive({ name: 'Aoi' })",
          to: "const form = reactive({ name: 'Aoi' })\nconst { name } = toRefs(form)",
        },
        { edit: "App.vue", find: "{{ form.name }}", to: "{{ name }}" },
        { click: "名前を替える" },
      ],
    },
  ],
};

export const reactivityExercise: VueExercise = {
  id: "reactivity-blank",
  title: "在庫の数を動かす",
  description:
    "「1つ売る」を押すと、在庫が減る画面です。`___`を、値を包む関数と、中身を読み書きする書き方に変えます。",
  files: [
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { ref } from 'vue'

const stock = ___(3)

function sell() {
  if (stock.___ > 0) {
    stock.___--
  }
}
</script>

<template>
  <p>在庫: {{ stock }}個</p>
  <button @click="sell">1つ売る</button>
</template>`,
    },
  ],
  answer: {
    "App.vue": `<script setup lang="ts">
import { ref } from 'vue'

const stock = ref(3)

function sell() {
  if (stock.value > 0) {
    stock.value--
  }
}
</script>

<template>
  <p>在庫: {{ stock }}個</p>
  <button @click="sell">1つ売る</button>
</template>`,
  },
  hints: [
    "数を1つ包んで、変化を画面へ伝える関数。1行目で読み込んである",
    "scriptの中では、包みの中身を`.value`で読み書きする。templateの中では要らない",
  ],
  checks: [
    { name: "はじめは3個", steps: [{ see: "在庫: 3個" }] },
    {
      name: "1回押すと2個になる",
      steps: [{ click: "1つ売る" }, { see: "在庫: 2個" }],
    },
    {
      name: "4回押しても、0個より減らない",
      steps: [{ click: "1つ売る", times: 4 }, { see: "在庫: 0個" }],
    },
  ],
};
