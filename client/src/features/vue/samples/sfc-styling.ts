import type { VueExercise, VueSample } from "../core/types";

export const sfcStylingSample: VueSample = {
  id: "sfc-styling",
  title: "スタイルが、どこまで届くか",
  lead: "親と子の両方に、`.title`というクラスがあります。親のスタイルが子へ届く場合と届かない場合を、書き換えて見比べます。",
  files: [
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import { ref } from 'vue'
import NewsCard from './NewsCard.vue'

const color = ref('#d14a22')
</script>

<template>
  <h2 class="title">親の見出し</h2>
  <label>見出しの色 <input v-model="color" type="color" /></label>
  <NewsCard />
</template>

<style scoped>
.title {
  color: v-bind(color);
}
</style>`,
    },
    {
      name: "NewsCard.vue",
      code: `<template>
  <section class="news">
    <h3 class="title">子の見出し</h3>
    <p>子の本文</p>
  </section>
</template>

<style scoped>
.news {
  padding: 12px 16px;
  border: 2px solid #42b883;
  border-radius: 12px;
}
</style>`,
    },
  ],
  missions: [
    {
      id: "bind",
      text: "「見出しの色」で別の色を選ぶ。`v-bind(color)`を通して、scriptの値がCSSに入る",
      done: ({ inputs, html, first }) => inputs > 0 && html !== first.html,
      solve: [{ type: "css=input", text: "#2255cc" }],
    },
    {
      id: "unscoped",
      text: "`App.vue`の`<style scoped>`から`scoped`を消す。子の見出しまで、同じ色になる",
      done: ({ healthy, code }) => healthy && /<style>/.test(code["App.vue"]),
      solve: [{ edit: "App.vue", find: "<style scoped>", to: "<style>" }],
    },
    {
      id: "deep",
      text: "`scoped`を戻し、`.title {`を`.title, :deep(.title) {`に変える。`scoped`のまま、子の見出しにも届く",
      done: ({ healthy, code }) =>
        healthy &&
        /<style scoped>/.test(code["App.vue"]) &&
        /:deep\(\s*\.title\s*\)/.test(code["App.vue"]),
      solve: [
        { edit: "App.vue", find: ".title {", to: ".title, :deep(.title) {" },
      ],
    },
  ],
  note: "`:deep(.title)`は、この部品の要素の中にある`.title`を選びます。これだけにすると、いちばん外側にある親の見出しからは色が外れます。結果の「HTML」を開くと、`scoped`が付ける目印の`data-v-…`が見えます。`<style module>`のクラス名は、この枠では`_クラス名_目印`の形に変わります。ViteやNuxtで付く名前とは、形が違います。",
};

export const sfcStylingExercise: VueExercise = {
  id: "sfc-styling-blank",
  title: "子の中のボタンだけを、親から整える",
  description:
    "`SignupForm.vue`の中にあるボタンの角を、使う側の`App.vue`から丸くします。ほかの場所のボタンには影響させません。",
  files: [
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import OtherPart from './OtherPart.vue'
import SignupForm from './SignupForm.vue'
</script>

<template>
  <div class="signup">
    <SignupForm />
  </div>
  <OtherPart />
</template>

<style ___>
.signup ___(button) {
  border-radius: 24px;
}
</style>`,
    },
    {
      name: "SignupForm.vue",
      code: `<template>
  <form>
    <p>メールで最新の情報を受け取る</p>
    <button type="button">登録する</button>
  </form>
</template>`,
    },
    {
      name: "OtherPart.vue",
      code: `<template>
  <footer>
    <button type="button">上へ戻る</button>
  </footer>
</template>`,
    },
  ],
  answer: {
    "App.vue": `<script setup lang="ts">
import OtherPart from './OtherPart.vue'
import SignupForm from './SignupForm.vue'
</script>

<template>
  <div class="signup">
    <SignupForm />
  </div>
  <OtherPart />
</template>

<style scoped>
.signup :deep(button) {
  border-radius: 24px;
}
</style>`,
  },
  hints: [
    "この部品の中だけに効かせるための、`<style>`の属性",
    "`scoped`のまま、子の中の要素に届かせる書き方。`:`で始まる",
  ],
  checks: [
    {
      name: "「登録する」の角が24pxになる",
      steps: [
        { style: "css=.signup button", property: "border-radius", is: "24px" },
      ],
    },
    {
      name: "「上へ戻る」の角は、元の8pxのまま",
      steps: [
        { style: "css=footer button", property: "border-radius", is: "8px" },
      ],
    },
    {
      name: "親の目印（`data-v-…`）が付き、`scoped`で書けている",
      steps: [{ scoped: "css=.signup" }],
    },
  ],
};
