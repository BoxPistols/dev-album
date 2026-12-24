import type { VueExercise, VueSample } from "../core/types";

const HINT = "打つと、すぐ親へ伝わります";

export const latestFeaturesSample: VueSample = {
  id: "latest-features",
  title: "Vue 3.5の新しい書き方を、1つの部品で",
  lead: "`TextField.vue`に、propsの分割代入・`defineModel`・`useId`・`useTemplateRef`を集めました。古い書き方へ戻すと、何が起きるかも試せます。",
  files: [
    {
      name: "TextField.vue",
      code: `<script setup lang="ts">
import { useId, useTemplateRef } from 'vue'

const { label, hint = '${HINT}' } = defineProps<{
  label: string
  hint?: string
}>()
const model = defineModel<string>({ default: '' })
const id = useId()
const field = useTemplateRef<HTMLInputElement>('field')
</script>

<template>
  <div>
    <label :for="id">{{ label }}</label><br />
    <input :id="id" ref="field" v-model="model" />
    <button @click="field?.focus()">{{ label }}の欄へ</button>
    <p>{{ hint }}</p>
  </div>
</template>`,
    },
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { ref } from 'vue'
import TextField from './TextField.vue'

const name = ref('')
const company = ref('')
</script>

<template>
  <TextField v-model="name" label="名前" />
  <TextField v-model="company" label="会社" />
  <p>親が持つ値: {{ name || '空' }} / {{ company || '空' }}</p>
</template>`,
    },
  ],
  missions: [
    {
      id: "model",
      text: "どちらかの欄に打つ。`defineModel`の1行で、親の値まで変わる",
      done: ({ inputs, text }) =>
        inputs > 0 && !text.includes("親が持つ値: 空 / 空"),
      solve: [{ type: "css=input", text: "Aoi" }],
    },
    {
      id: "default",
      text: '`App.vue`の片方の`TextField`に`hint="全角で書きます"`を足す。足した側だけ、既定の文が替わる',
      done: ({ healthy, first }) =>
        healthy && first.text.split(HINT).length === 2,
      solve: [
        {
          edit: "App.vue",
          find: 'label="名前"',
          to: 'label="名前" hint="全角で書きます"',
        },
      ],
    },
    {
      id: "id",
      text: "`useId()`を`'field'`に変え、「会社」のラベルの文字を押す。idが重なり、「名前」の欄が選ばれる",
      done: ({ healthy, code, clicks }) =>
        healthy &&
        clicks > 0 &&
        /const id = (['"])[^'"]+\1/.test(code["TextField.vue"]),
      solve: [
        { edit: "TextField.vue", find: "= useId()", to: "= 'field'" },
        { click: "css=div:nth-of-type(2) label" },
      ],
    },
  ],
};

export const latestFeaturesExercise: VueExercise = {
  id: "latest-features-blank",
  title: "2つの値を、まとめて双方向に",
  description:
    "開始日と終了日を持つ`DateRange.vue`です。名前付きの`defineModel`を2つ使い、親とつなぎます。",
  files: [
    {
      name: "DateRange.vue",
      code: `<script setup lang="ts">
const from = ___<string>('from')
const to = defineModel<string>('___')
</script>

<template>
  <label>開始 <input v-model="from" type="date" /></label>
  <label>終了 <input v-model="to" type="date" /></label>
</template>`,
    },
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { ref } from 'vue'
import DateRange from './DateRange.vue'

const from = ref('2026-04-01')
const to = ref('2026-04-30')
</script>

<template>
  <DateRange ___:from="from" v-model:to="to" />
  <p>期間: {{ from }}から{{ to }}まで</p>
</template>`,
    },
  ],
  answer: {
    "DateRange.vue": `<script setup lang="ts">
const from = defineModel<string>('from')
const to = defineModel<string>('to')
</script>

<template>
  <label>開始 <input v-model="from" type="date" /></label>
  <label>終了 <input v-model="to" type="date" /></label>
</template>`,
    "App.vue": `<script setup lang="ts">
import { ref } from 'vue'
import DateRange from './DateRange.vue'

const from = ref('2026-04-01')
const to = ref('2026-04-30')
</script>

<template>
  <DateRange v-model:from="from" v-model:to="to" />
  <p>期間: {{ from }}から{{ to }}まで</p>
</template>`,
  },
  hints: [
    "2行目と同じ、importの要らない関数",
    "親は`v-model:to`でつないでいる。渡す名前をそろえる",
    "名前付きの双方向は、`v-model:名前`の形",
  ],
  checks: [
    {
      name: "はじめの日付が、親と子で同じ",
      steps: [{ see: "期間: 2026-04-01から2026-04-30まで" }],
    },
    {
      name: "開始日を変えると、親の表示も変わる",
      steps: [
        { type: "css=label:nth-of-type(1) input", text: "2026-05-01" },
        { see: "2026-05-01から" },
      ],
    },
    {
      name: "終了日を変えると、親の表示も変わる",
      steps: [
        { type: "css=label:nth-of-type(2) input", text: "2026-05-31" },
        { see: "2026-05-31まで" },
      ],
    },
  ],
};
