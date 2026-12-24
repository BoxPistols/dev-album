import type { VueExercise, VueSample } from "../core/types";

export const lifecycleSample: VueSample = {
  id: "lifecycle",
  title: "出たとき、消えたときに動く処理",
  lead: "ボタンで`Timer.vue`を出したり消したりします。「コンソール」のタブを開いておくと、`onMounted`と`onUnmounted`が動いた順番が見えます。",
  files: [
    {
      name: "Timer.vue",
      code: `<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

const seconds = ref(0)
let timer = 0

onMounted(() => {
  console.log('onMounted: 数え始める')
  timer = window.setInterval(() => {
    seconds.value++
    console.log(seconds.value + '秒')
  }, 1000)
})

onUnmounted(() => {
  window.clearInterval(timer)
  console.log('onUnmounted: 画面から消えた')
})
</script>

<template>
  <p>表示してから{{ seconds }}秒</p>
</template>`,
    },
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { ref } from 'vue'
import Timer from './Timer.vue'

const isShown = ref(false)
</script>

<template>
  <button @click="isShown = !isShown">
    {{ isShown ? 'タイマーを消す' : 'タイマーを出す' }}
  </button>
  <Timer v-if="isShown" />
</template>`,
    },
  ],
  missions: [
    {
      id: "mount",
      text: "「タイマーを出す」を押す。`onMounted`が1回だけ動き、秒数が進む",
      done: ({ logs }) => logs.includes("onMounted: 数え始める"),
      solve: [{ click: "タイマーを出す" }],
    },
    {
      id: "unmount",
      text: "「タイマーを消す」を押す。`onUnmounted`が動き、コンソールの秒数も止まる",
      done: ({ logs }) => logs.includes("onUnmounted: 画面から消えた"),
      solve: [{ click: "タイマーを出す" }, { click: "タイマーを消す" }],
    },
    {
      id: "leak",
      text: "`window.clearInterval(timer)`の行を消して、出してから消す。画面に無いのに、コンソールの秒数が増え続ける",
      done: ({ logs }) => {
        const gone = logs.lastIndexOf("onUnmounted: 画面から消えた");
        return (
          gone >= 0 &&
          logs.slice(gone).some((text) => /^\d+秒$/.test(text)) &&
          !logs.slice(gone).includes("onMounted: 数え始める")
        );
      },
      solve: [
        { edit: "Timer.vue", find: "  window.clearInterval(timer)\n", to: "" },
        { click: "タイマーを出す" },
        { click: "タイマーを消す" },
        { wait: 1200 },
      ],
    },
  ],
};

export const lifecycleExercise: VueExercise = {
  id: "lifecycle-blank",
  title: "登録と解除を、対にする",
  description:
    "`KeyCounter.vue`が画面にある間だけ、キーを押した回数を数えます。登録する時点と、解除する時点を`___`に書きます。",
  files: [
    {
      name: "KeyCounter.vue",
      code: `<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { total } from './total'

function add() {
  total.value++
}

___(() => {
  window.addEventListener('keydown', add)
})

___(() => {
  window.___('keydown', add)
})
</script>

<template>
  <p>キーを数えています</p>
</template>`,
    },
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { ref } from 'vue'
import KeyCounter from './KeyCounter.vue'
import { total } from './total'

const isShown = ref(true)
</script>

<template>
  <button @click="isShown = !isShown">
    {{ isShown ? '数えるのをやめる' : '数え始める' }}
  </button>
  <KeyCounter v-if="isShown" />
  <p>押した回数: {{ total }}</p>
</template>`,
    },
    {
      name: "total.ts",
      code: `import { ref } from 'vue'

export const total = ref(0)`,
    },
  ],
  answer: {
    "KeyCounter.vue": `<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { total } from './total'

function add() {
  total.value++
}

onMounted(() => {
  window.addEventListener('keydown', add)
})

onUnmounted(() => {
  window.removeEventListener('keydown', add)
})
</script>

<template>
  <p>キーを数えています</p>
</template>`,
  },
  hints: [
    "部品が画面に出た直後に、1回だけ動くフック",
    "部品が画面から消えたあとに動くフック",
    "`addEventListener`と対になる、解除のための関数。渡す関数は登録したときと同じもの",
  ],
  checks: [
    {
      name: "出ている間は、キーを押すと数が増える",
      steps: [{ press: "a" }, { press: "b" }, { see: "押した回数: 2" }],
    },
    {
      name: "消したあとは、キーを押しても増えない",
      steps: [
        { press: "a" },
        { click: "数えるのをやめる" },
        { press: "b" },
        { see: "押した回数: 1" },
      ],
    },
  ],
  note: "手で確かめるときは、結果の枠の中を1回押してから、キーを打ちます。",
};
