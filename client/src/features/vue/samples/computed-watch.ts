import type { VueExercise, VueSample } from "../core/types";

export const computedWatchSample: VueSample = {
  id: "computed-watch",
  title: "作るcomputed、反応するwatch",
  lead: "合計は`computed`が作り、数量が変わった記録は`watch`が残します。「コンソール」のタブで、合計を何回計算したかも見られます。",
  files: [
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const quantity = ref(1)
const history = ref<string[]>([])

const total = computed(() => {
  console.log('合計を計算した')
  return 1000 * quantity.value
})

watch(quantity, (now, before) => {
  history.value.push(before + '個から' + now + '個へ')
})
</script>

<template>
  <p>数量: {{ quantity }}</p>
  <button @click="quantity++">1つ増やす</button>
  <p>合計: {{ total }}円</p>
  <p>請求書に書く合計: {{ total }}円</p>
  <ol>
    <li v-for="row in history" :key="row">{{ row }}</li>
  </ol>
</template>`,
    },
  ],
  missions: [
    {
      id: "both",
      text: "「1つ増やす」を押す。合計が作り直され、下に記録が1行増える",
      done: ({ text }) => text.includes("1個から2個へ"),
      solve: [{ click: "1つ増やす" }],
    },
    {
      id: "cache",
      text: "`computed(() => {`から始まる部分を`() => {`に変えて末尾の`)`を取り、templateの2か所を`{{ total() }}`にする。コンソールの「合計を計算した」が、2回ずつに増える",
      done: ({ healthy, code, logs, clicks }) =>
        healthy &&
        !/computed\(/.test(code["App.vue"]) &&
        logs.filter((text) => text === "合計を計算した").length >=
          2 * (clicks + 1),
      solve: [
        { edit: "App.vue", find: "computed(() => {", to: "() => {" },
        {
          edit: "App.vue",
          find: "quantity.value\n})",
          to: "quantity.value\n}",
        },
        { edit: "App.vue", find: "{{ total }}", to: "{{ total() }}" },
        { edit: "App.vue", find: "{{ total }}", to: "{{ total() }}" },
      ],
    },
    {
      id: "immediate",
      text: "`watch`の最後の`})`を`}, { immediate: true })`に変える。押す前から、1行目が出る",
      done: ({ healthy, first }) =>
        healthy && first.text.includes("undefined個から1個へ"),
      solve: [
        {
          edit: "App.vue",
          find: "'個へ')\n})",
          to: "'個へ')\n}, { immediate: true })",
        },
      ],
    },
  ],
};

export const computedWatchExercise: VueExercise = {
  id: "computed-watch-blank",
  title: "打つたびに絞り込む一覧",
  description:
    "打った文字を含む果物だけを並べ、打った回数も数えます。作る側と反応する側を、`___`に書き分けます。",
  files: [
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const fruits = ['りんご', 'みかん', 'ぶどう', 'いちご']
const word = ref('')
const times = ref(0)

const found = ___(() =>
  fruits.filter((fruit) => fruit.includes(word.value)),
)

___(word, () => {
  times.value++
})
</script>

<template>
  <label>絞り込む <input v-model="word" /></label>
  <p>{{ found.length }}件（打った回数: {{ times }}）</p>
  <ul>
    <li v-for="fruit in ___" :key="fruit">{{ fruit }}</li>
  </ul>
</template>`,
    },
  ],
  answer: {
    "App.vue": `<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const fruits = ['りんご', 'みかん', 'ぶどう', 'いちご']
const word = ref('')
const times = ref(0)

const found = computed(() =>
  fruits.filter((fruit) => fruit.includes(word.value)),
)

watch(word, () => {
  times.value++
})
</script>

<template>
  <label>絞り込む <input v-model="word" /></label>
  <p>{{ found.length }}件（打った回数: {{ times }}）</p>
  <ul>
    <li v-for="fruit in found" :key="fruit">{{ fruit }}</li>
  </ul>
</template>`,
  },
  hints: [
    "画面に出す値を、別の値から作るほう",
    "値が変わったときに、別のことをするほう",
    "並べるのは、絞り込んだあとの配列",
  ],
  checks: [
    {
      name: "はじめは4件",
      steps: [{ count: "li", is: 4 }, { see: "4件（打った回数: 0）" }],
    },
    {
      name: "「ご」と打つと、2件に絞られる",
      steps: [
        { type: "css=input", text: "ご" },
        { count: "li", is: 2 },
        { see: "2件（打った回数: 1）" },
      ],
    },
  ],
};
