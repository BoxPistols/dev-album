import type { VueExercise, VueSample } from "../core/types";

export const scriptSetupSample: VueSample = {
  id: "script-setup",
  title: "2つの書き方を、並べて動かす",
  lead: "同じカウンターを、Options APIと`<script setup>`で書いてあります。同じ変更をそれぞれに加えて、直す場所の違いを比べます。",
  files: [
    {
      name: "SetupCounter.vue",
      code: `<script setup lang="ts">
import { computed, ref } from 'vue'

const count = ref<number>(0)
const result = computed(() => count.value * 2)
</script>

<template>
  <button @click="count++">script setup: {{ count }}</button>
  <p>計算の結果: {{ result }}</p>
</template>`,
    },
    {
      name: "OptionsCounter.vue",
      code: `<script lang="ts">
import { defineComponent } from 'vue'

export default defineComponent({
  data() {
    return { count: 0 }
  },
  computed: {
    result(): number {
      return this.count * 2
    },
  },
})
</script>

<template>
  <button @click="count++">Options API: {{ count }}</button>
  <p>計算の結果: {{ result }}</p>
</template>`,
    },
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import OptionsCounter from './OptionsCounter.vue'
import SetupCounter from './SetupCounter.vue'
</script>

<template>
  <SetupCounter />
  <hr />
  <OptionsCounter />
</template>`,
    },
  ],
  missions: [
    {
      id: "both",
      text: "2つのボタンを、それぞれ押す。どちらも同じ動きをする",
      done: ({ text }) =>
        /script setup: [1-9]/.test(text) && /Options API: [1-9]/.test(text),
      solve: [{ click: "script setup" }, { click: "Options API" }],
    },
    {
      id: "triple",
      text: "2つのファイルの`* 2`を、どちらも`* 3`に変える。`count.value`と`this.count`の違いを見比べる",
      done: ({ healthy, code }) =>
        healthy &&
        /count\.value\s*\*\s*3/.test(code["SetupCounter.vue"]) &&
        /this\.count\s*\*\s*3/.test(code["OptionsCounter.vue"]),
      solve: [
        { edit: "SetupCounter.vue", find: "* 2", to: "* 3" },
        { edit: "OptionsCounter.vue", find: "* 2", to: "* 3" },
      ],
    },
    {
      id: "type",
      text: "`ref<number>(0)`の`number`を`string`に変える。型が合わなくても、結果はそのまま動く",
      done: ({ healthy, code }) =>
        healthy && /ref<string>\(0\)/.test(code["SetupCounter.vue"]),
      solve: [
        {
          edit: "SetupCounter.vue",
          find: "ref<number>(0)",
          to: "ref<string>(0)",
        },
      ],
    },
  ],
  note: "型の注釈は、動かす前に取り除かれます。型の間違いを見つけるのは、エディタと`vue-tsc`の役目で、この枠は調べません。",
};

export const scriptSetupExercise: VueExercise = {
  id: "script-setup-blank",
  title: "Options APIを、script setupに書き直す",
  description:
    "Options APIで`data`に`quantity: 1`、`computed`に`total`を持っていた部品の書き直しです。`___`を埋めて、同じ動きに仕上げます。",
  files: [
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { computed, ref } from 'vue'

const price = 1200
const quantity = ___(1)
const total = ___(() => price * quantity.value)

function add() {
  quantity.___++
}
</script>

<template>
  <p>{{ quantity }}個で{{ total }}円</p>
  <button @click="add">1つ増やす</button>
</template>`,
    },
  ],
  answer: {
    "App.vue": `<script setup lang="ts">
import { computed, ref } from 'vue'

const price = 1200
const quantity = ref(1)
const total = computed(() => price * quantity.value)

function add() {
  quantity.value++
}
</script>

<template>
  <p>{{ quantity }}個で{{ total }}円</p>
  <button @click="add">1つ増やす</button>
</template>`,
  },
  hints: [
    "`data`に書いていた値は、`ref`で包む",
    "ほかの値から決まる値は、`computed`に関数を渡して作る",
    "`this.quantity`の代わりに、`quantity.value`を読み書きする",
  ],
  checks: [
    { name: "はじめは1個で1200円", steps: [{ see: "1個で1200円" }] },
    {
      name: "1回押すと、個数も合計も変わる",
      steps: [{ click: "1つ増やす" }, { see: "2個で2400円" }],
    },
  ],
};
