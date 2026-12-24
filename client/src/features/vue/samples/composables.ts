import type { VueExercise, VueSample } from "../core/types";

export const composablesSample: VueSample = {
  id: "composables",
  title: "同じロジックを、2か所で使う",
  lead: "得点を数えるロジックを`useCounter.ts`に切り出し、赤と白の2か所で呼んでいます。状態が、呼んだ回数だけ別々に作られることを確かめます。",
  files: [
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { useCounter } from './useCounter'

const { count: red, add: addRed } = useCounter(1)
const { count: white, add: addWhite } = useCounter(1)
</script>

<template>
  <p>赤: {{ red }}点</p>
  <button @click="addRed">赤に加点</button>

  <p>白: {{ white }}点</p>
  <button @click="addWhite">白に加点</button>
</template>`,
    },
    {
      name: "useCounter.ts",
      code: `import { ref } from 'vue'

export function useCounter(step: number) {
  const count = ref(0)

  function add() {
    count.value += step
  }

  return { count, add }
}`,
    },
  ],
  missions: [
    {
      id: "separate",
      text: "「赤に加点」だけを押す。白の点は変わらない",
      done: ({ text }) => /赤: [1-9]\d*点.*白: 0点/.test(text),
      solve: [{ click: "赤に加点" }],
    },
    {
      id: "step",
      text: "白の`useCounter(1)`を`useCounter(3)`に変えて、「白に加点」を押す。引数で動きが変わる",
      done: ({ healthy, text }) => {
        const points = Number(text.match(/白: (\d+)点/)?.[1] ?? 0);
        return healthy && points > 0 && points % 3 === 0;
      },
      solve: [
        {
          edit: "App.vue",
          find: "add: addWhite } = useCounter(1)",
          to: "add: addWhite } = useCounter(3)",
        },
        { click: "白に加点" },
      ],
    },
    {
      id: "shared",
      text: "`useCounter.ts`の`const count = ref(0)`を、`export function`の上の行へ移す。どちらを押しても、同じ点になる",
      done: ({ healthy, code, text }) => {
        const source = code["useCounter.ts"];
        const [, red, white] = text.match(/赤: (\d+)点.*白: (\d+)点/) ?? [];
        return (
          healthy &&
          source.indexOf("ref(0)") < source.indexOf("export function") &&
          red !== "0" &&
          red === white
        );
      },
      solve: [
        { edit: "useCounter.ts", find: "  const count = ref(0)\n\n", to: "" },
        {
          edit: "useCounter.ts",
          find: "export function",
          to: "const count = ref(0)\n\nexport function",
        },
        { click: "赤に加点" },
      ],
    },
  ],
};

export const composablesExercise: VueExercise = {
  id: "composables-blank",
  title: "開け閉めのロジックを切り出す",
  description:
    "開いているかどうかと、切り替える関数を持つ`useToggle.ts`を仕上げます。`App.vue`は、2つのパネルでこれを使います。",
  files: [
    {
      name: "useToggle.ts",
      code: `import { ref } from 'vue'

export function useToggle(initial: boolean) {
  const isOpen = ref(___)

  function toggle() {
    isOpen.value = !isOpen.___
  }

  return { ___, toggle }
}`,
    },
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { useToggle } from './useToggle'

const { isOpen: menuOpen, toggle: toggleMenu } = useToggle(true)
const { isOpen: helpOpen, toggle: toggleHelp } = useToggle(false)
</script>

<template>
  <button @click="toggleMenu">メニューの切り替え</button>
  <p v-if="menuOpen">メニューの中身</p>

  <button @click="toggleHelp">ヘルプの切り替え</button>
  <p v-if="helpOpen">ヘルプの中身</p>
</template>`,
    },
  ],
  answer: {
    "useToggle.ts": `import { ref } from 'vue'

export function useToggle(initial: boolean) {
  const isOpen = ref(initial)

  function toggle() {
    isOpen.value = !isOpen.value
  }

  return { isOpen, toggle }
}`,
  },
  hints: [
    "はじめの値は、引数で受け取っている",
    "`.ts`の中でも、refの中身は`.value`で読み書きする",
    "使う側が`{ isOpen, toggle }`として受け取れるように返す",
  ],
  checks: [
    {
      name: "メニューは開いて、ヘルプは閉じて始まる",
      steps: [{ see: "メニューの中身" }, { notSee: "ヘルプの中身" }],
    },
    {
      name: "ヘルプだけを切り替えても、メニューは変わらない",
      steps: [
        { click: "ヘルプの切り替え" },
        { see: "ヘルプの中身" },
        { see: "メニューの中身" },
      ],
    },
    {
      name: "2回切り替えると、元に戻る",
      steps: [
        { click: "メニューの切り替え", times: 2 },
        { see: "メニューの中身" },
      ],
    },
  ],
};
