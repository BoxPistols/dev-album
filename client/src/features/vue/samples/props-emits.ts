import type { VueExercise, VueSample } from "../core/types";

export const propsEmitsSample: VueSample = {
  id: "props-emits",
  title: "親と子で、値を渡し合う",
  lead: "枚数は親の`App.vue`が持ち、増減のボタンは子の`Stepper.vue`にあります。下へは`:max`、上へは`@order`、両方向は`v-model`で伝わります。",
  files: [
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { ref } from 'vue'
import Stepper from './Stepper.vue'

const tickets = ref(1)
const message = ref('まだ申し込んでいません')

function onOrder(amount: number) {
  message.value = amount + '枚で申し込みました'
}
</script>

<template>
  <h2>チケットの申し込み</h2>
  <Stepper v-model="tickets" :max="5" @order="onOrder" />
  <p>親が持つ枚数: {{ tickets }}</p>
  <p>{{ message }}</p>
</template>`,
    },
    {
      name: "Stepper.vue",
      code: `<script setup lang="ts">
const { max = 3 } = defineProps<{ max?: number }>()
const model = defineModel<number>({ required: true })
const emit = defineEmits<{ order: [amount: number] }>()
</script>

<template>
  <p>{{ model }}枚（{{ max }}枚まで）</p>
  <button :disabled="model <= 1" @click="model--">減らす</button>
  <button :disabled="model >= max" @click="model++">増やす</button>
  <button @click="emit('order', model)">申し込む</button>
</template>`,
    },
  ],
  missions: [
    {
      id: "model",
      text: "「増やす」を押す。子のボタンで、親が持つ枚数が変わる（`v-model`）",
      done: ({ text }) => /親が持つ枚数: [2-9]/.test(text),
      solve: [{ click: "増やす" }],
    },
    {
      id: "emit",
      text: "「申し込む」を押す。子の`emit`を受けて、親の`onOrder`が動く",
      done: ({ text }) => text.includes("枚で申し込みました"),
      solve: [{ click: "申し込む" }],
    },
    {
      id: "default",
      text: '`App.vue`の`:max="5"`を消す。子が決めた既定値の「3枚まで」になる',
      done: ({ healthy, text }) => healthy && text.includes("（3枚まで）"),
      solve: [{ edit: "App.vue", find: ' :max="5"', to: "" }],
    },
    {
      id: "colon",
      text: '`:max="5"`の先頭の`:`だけを消す。数の5ではなく文字の`"5"`が渡り、注意が出る',
      done: ({ seenProblems }) =>
        seenProblems.some((title) =>
          title.startsWith("maxに渡した値の種類が違います"),
        ),
      solve: [{ edit: "App.vue", find: ':max="5"', to: 'max="5"' }],
    },
  ],
};

export const propsEmitsExercise: VueExercise = {
  id: "props-emits-blank",
  title: "検索の言葉を、親へ知らせる",
  description:
    "子の`SearchBox.vue`で打った言葉を、「検索」を押したときに親へ渡します。知らせる側と受け取る側の`___`を埋めます。",
  files: [
    {
      name: "SearchBox.vue",
      code: `<script setup lang="ts">
import { ref } from 'vue'

const emit = ___<{ search: [word: string] }>()
const word = ref('')

function submit() {
  emit('___', word.value)
}
</script>

<template>
  <form @submit.prevent="submit">
    <label>言葉 <input v-model="word" /></label>
    <button type="submit">検索</button>
  </form>
</template>`,
    },
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { ref } from 'vue'
import SearchBox from './SearchBox.vue'

const last = ref('まだ無し')
</script>

<template>
  <SearchBox ___="last = $event" />
  <p>最後に検索した言葉: {{ last }}</p>
</template>`,
    },
  ],
  answer: {
    "SearchBox.vue": `<script setup lang="ts">
import { ref } from 'vue'

const emit = defineEmits<{ search: [word: string] }>()
const word = ref('')

function submit() {
  emit('search', word.value)
}
</script>

<template>
  <form @submit.prevent="submit">
    <label>言葉 <input v-model="word" /></label>
    <button type="submit">検索</button>
  </form>
</template>`,
    "App.vue": `<script setup lang="ts">
import { ref } from 'vue'
import SearchBox from './SearchBox.vue'

const last = ref('まだ無し')
</script>

<template>
  <SearchBox @search="last = $event" />
  <p>最後に検索した言葉: {{ last }}</p>
</template>`,
  },
  hints: [
    "起こすイベントを宣言する、importの要らない関数",
    "宣言した名前（`search`）と同じ名前で知らせる",
    "親は`@イベント名`で受け取る。渡された値は`$event`に入っている",
  ],
  checks: [
    {
      name: "押す前は「まだ無し」のまま",
      steps: [
        { type: "css=input", text: "りんご" },
        { see: "最後に検索した言葉: まだ無し" },
      ],
    },
    {
      name: "「検索」を押すと、打った言葉が親に届く",
      steps: [
        { type: "css=input", text: "りんご" },
        { click: "検索" },
        { see: "最後に検索した言葉: りんご" },
      ],
    },
  ],
};
