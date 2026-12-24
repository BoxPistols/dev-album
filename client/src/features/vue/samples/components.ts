import type { VueExercise, VueSample } from "../core/types";

const APP = `<script setup lang="ts">
import UserCard from './UserCard.vue'
</script>

<template>
  <h1>メンバー一覧</h1>
  <UserCard name="佐藤" role="エンジニア" />
  <UserCard name="鈴木" role="デザイナー">
    <p>今週は在宅です</p>
  </UserCard>
</template>`;

const USER_CARD = `<script setup lang="ts">
defineProps<{
  name: string
  role: string
}>()
</script>

<template>
  <section class="card">
    <h2>{{ name }}</h2>
    <p>{{ role }}</p>
    <slot>
      <p>紹介文はまだありません</p>
    </slot>
  </section>
</template>

<style scoped>
.card {
  margin-bottom: 12px;
  padding: 12px 16px;
  border: 2px solid #42b883;
  border-radius: 12px;
}
</style>`;

export const componentsSample: VueSample = {
  id: "components",
  title: "1つの部品を、何度も使う",
  lead: "`App.vue`が`UserCard.vue`を2回使っています。タブで行き来しながら、使う側と部品の側をそれぞれ書き換えます。",
  files: [
    { name: "App.vue", code: APP },
    { name: "UserCard.vue", code: USER_CARD },
  ],
  missions: [
    {
      id: "add",
      text: '`App.vue`に`<UserCard name="自分の名前" role="仕事" />`を1行足す。カードが増える',
      done: ({ healthy, first }) =>
        healthy && (first.html.match(/<section/g)?.length ?? 0) >= 3,
      solve: [
        {
          edit: "App.vue",
          find: '<UserCard name="佐藤" role="エンジニア" />',
          to: '<UserCard name="佐藤" role="エンジニア" />\n  <UserCard name="高橋" role="企画" />',
        },
      ],
    },
    {
      id: "style",
      text: "`UserCard.vue`の`#42b883`を、`orange`など別の色に変える。1か所の書き換えで、すべてのカードが変わる",
      done: ({ healthy, code }) =>
        healthy &&
        /border:[^;]+;/.test(code["UserCard.vue"]) &&
        !code["UserCard.vue"].includes("#42b883"),
      solve: [{ edit: "UserCard.vue", find: "#42b883", to: "orange" }],
    },
    {
      id: "slot",
      text: "`App.vue`で、佐藤さんのカードも`<UserCard …>`と`</UserCard>`で挟み、間に文を書く。`<slot>`の場所に入る",
      done: ({ healthy, first }) => {
        const card = first.html
          .split("<section")
          .find((part) => part.includes("佐藤"));
        return (
          healthy &&
          card !== undefined &&
          !card.includes("紹介文はまだありません")
        );
      },
      solve: [
        {
          edit: "App.vue",
          find: '<UserCard name="佐藤" role="エンジニア" />',
          to: '<UserCard name="佐藤" role="エンジニア">\n    <p>APIの担当です</p>\n  </UserCard>',
        },
      ],
    },
  ],
};

export const componentsExercise: VueExercise = {
  id: "components-blank",
  title: "題と本文の、2つの差し込み口",
  description:
    "`NoticeBox.vue`に、`title`という名前の差し込み口と、名前の無い差し込み口を作ります。`App.vue`は書き終わっています。",
  files: [
    {
      name: "NoticeBox.vue",
      code: `<template>
  <section class="notice">
    <h2><___ name="___">お知らせ</___></h2>
    <___ />
  </section>
</template>

<style scoped>
.notice {
  padding: 12px 16px;
  border: 2px dashed #42b883;
}
</style>`,
    },
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import NoticeBox from './NoticeBox.vue'
</script>

<template>
  <NoticeBox>
    <template #title>メンテナンス</template>
    <p>22時から1時間、止まります</p>
  </NoticeBox>
  <NoticeBox>
    <p>題を書かないと、既定の題になります</p>
  </NoticeBox>
</template>`,
    },
  ],
  answer: {
    "NoticeBox.vue": `<template>
  <section class="notice">
    <h2><slot name="title">お知らせ</slot></h2>
    <slot />
  </section>
</template>

<style scoped>
.notice {
  padding: 12px 16px;
  border: 2px dashed #42b883;
}
</style>`,
  },
  hints: [
    "差し込み口は`<slot>`。閉じるタグも同じ名前にそろえる",
    "使う側は`#title`と書いている。差し込み口の`name`を、これに合わせる",
    "名前の無い`<slot />`には、`<template #…>`で囲まれていない中身が入る",
  ],
  checks: [
    {
      name: "`#title`に書いた文字が、`<h2>`の中に入る",
      steps: [{ see: "メンテナンス", in: "css=section h2" }],
    },
    {
      name: "題のほかの中身は、`<h2>`の外に出る",
      steps: [
        { see: "22時から1時間、止まります" },
        { notSee: "22時から", in: "css=section h2" },
      ],
    },
    {
      name: "題を書かない側には、既定の「お知らせ」が出る",
      steps: [{ see: "お知らせ", in: "css=section:nth-of-type(2) h2" }],
    },
  ],
};
