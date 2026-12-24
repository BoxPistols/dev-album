import type { VueExercise, VueSample } from "../core/types";

const MAIN = `import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router'

createApp(App).use(router).mount('#app')`;

export const routerSample: VueSample = {
  id: "router",
  title: "URLで、出す部品を切り替える",
  lead: "リンクを押すと、枠の上のURLが変わり、`<RouterView />`の中身だけが入れ替わります。戻る・進むのボタンも使えます。",
  files: [
    {
      name: "App.vue",
      code: `<template>
  <nav>
    <RouterLink to="/">ホーム</RouterLink>
    <RouterLink to="/users/sato">佐藤さん</RouterLink>
    <RouterLink to="/users/suzuki">鈴木さん</RouterLink>
  </nav>
  <RouterView />
</template>

<style scoped>
nav {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
}
/* いまの場所と同じリンクに、自動で付くクラス */
.router-link-exact-active {
  font-weight: bold;
  text-decoration-thickness: 3px;
}
</style>`,
    },
    {
      name: "router.ts",
      code: `import { createMemoryHistory, createRouter } from 'vue-router'
import Home from './Home.vue'
import User from './User.vue'

export const router = createRouter({
  // この枠にはURLが無いので、履歴をメモリに置く
  // 実際のアプリでは、createWebHistory()を使う
  history: createMemoryHistory(),
  routes: [
    { path: '/', component: Home },
    { path: '/users/:id', component: User },
  ],
})`,
    },
    {
      name: "User.vue",
      code: `<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
</script>

<template>
  <h2>ユーザー: {{ route.params.id }}</h2>
  <button @click="router.push('/')">コードからホームへ</button>
</template>`,
    },
    {
      name: "Home.vue",
      code: `<template>
  <h2>ホーム</h2>
  <p>上のリンクを押します</p>
</template>`,
    },
    { name: "main.ts", code: MAIN },
  ],
  readOnly: ["main.ts"],
  missions: [
    {
      id: "move",
      text: "「佐藤さん」か「鈴木さん」を押す。URLの`:id`の部分が、`route.params.id`に入る",
      done: ({ path }) => path === "/users/suzuki" || path === "/users/sato",
      solve: [{ click: "佐藤さん" }],
    },
    {
      id: "back",
      text: "リンクを押したあとで、URLの左の「←」を押す。ページを読み直さずに、1つ前へ戻る",
      done: ({ canForward }) => canForward,
      solve: [{ click: "佐藤さん" }, { go: "back" }],
    },
    {
      id: "add",
      text: '`App.vue`に`<RouterLink to="/users/自分の名前">`のリンクを足して押す。ルートを足さなくても、そのまま開ける',
      done: ({ healthy, path }) =>
        healthy && /^\/users\/(?!(?:sato|suzuki)$)./.test(path),
      solve: [
        {
          edit: "App.vue",
          find: "  </nav>",
          to: '    <RouterLink to="/users/aoi">Aoiさん</RouterLink>\n  </nav>',
        },
        { click: "Aoiさん" },
      ],
    },
    {
      id: "missing",
      text: "`router.ts`の`/users/:id`の行を消して、「佐藤さん」を押す。合うルートが無いという注意が出て、中身は空になる",
      done: ({ seenProblems }) =>
        seenProblems.some((title) => title.includes("合うルートがありません")),
      solve: [
        {
          edit: "router.ts",
          find: "    { path: '/users/:id', component: User },\n",
          to: "",
        },
        { click: "佐藤さん" },
      ],
    },
  ],
  note: "Vue Router 5で動かしています。URL欄は、ルーターが知らせる場所をこの枠が表示しているもので、ブラウザのURLは変わりません。",
};

export const routerLinkExercise: VueExercise = {
  id: "router-link-blank",
  title: "商品のページを、1つの部品で受ける",
  description:
    "リンクの行き先・ページを描く場所・URLの変わる部分を`___`に書き、`/items/pen`でも`/items/note`でも開くようにします。",
  files: [
    {
      name: "App.vue",
      code: `<template>
  <nav>
    <RouterLink ___="/items/pen">ペン</RouterLink>
    <RouterLink to="/items/note">ノート</RouterLink>
  </nav>
  <___ />
</template>`,
    },
    {
      name: "router.ts",
      code: `import { createMemoryHistory, createRouter } from 'vue-router'
import Item from './Item.vue'
import Top from './Top.vue'

export const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/', component: Top },
    { path: '/items/___', component: Item },
  ],
})`,
    },
    {
      name: "Item.vue",
      code: `<template>
  <h2>商品: {{ $route.params.id }}</h2>
</template>`,
    },
    {
      name: "Top.vue",
      code: `<template>
  <p>商品を選びます</p>
</template>`,
    },
    { name: "main.ts", code: MAIN },
  ],
  answer: {
    "App.vue": `<template>
  <nav>
    <RouterLink to="/items/pen">ペン</RouterLink>
    <RouterLink to="/items/note">ノート</RouterLink>
  </nav>
  <RouterView />
</template>`,
    "router.ts": `import { createMemoryHistory, createRouter } from 'vue-router'
import Item from './Item.vue'
import Top from './Top.vue'

export const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/', component: Top },
    { path: '/items/:id', component: Item },
  ],
})`,
  },
  hints: [
    "`<RouterLink>`に行き先を渡すprops。次の行と同じ",
    "いまのURLに合う部品が描かれる場所。`<RouterLink>`と対になる部品",
    "変わる部分は`:`と名前で書く。`Item.vue`は`params.id`を読んでいる",
  ],
  checks: [
    {
      name: "はじめは「商品を選びます」が出る",
      steps: [{ see: "商品を選びます" }],
    },
    {
      name: "「ペン」を押すと、`pen`のページになる",
      steps: [{ click: "ペン" }, { wait: 30 }, { see: "商品: pen" }],
    },
    {
      name: "続けて「ノート」を押すと、`note`に変わる",
      steps: [
        { click: "ペン" },
        { wait: 30 },
        { click: "ノート" },
        { wait: 30 },
        { see: "商品: note" },
      ],
    },
  ],
};

export const routerExercise: VueExercise = {
  id: "router-blank",
  title: "ログインしていない人を、入口へ戻す",
  description:
    "`/mypage`は、ログインした人だけが見られるページです。遷移の直前に動くガードの名前と、送り先を`___`に書きます。",
  files: [
    {
      name: "router.ts",
      code: `import { createMemoryHistory, createRouter } from 'vue-router'
import Login from './Login.vue'
import MyPage from './MyPage.vue'
import { isLoggedIn } from './session'

export const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/', component: Login },
    { path: '/mypage', component: MyPage, meta: { requiresAuth: true } },
  ],
})

router.___((to) => {
  if (to.meta.requiresAuth && !isLoggedIn.value) {
    return '___'
  }
})`,
    },
    {
      name: "App.vue",
      code: `<template>
  <nav>
    <RouterLink to="/mypage">マイページを開く</RouterLink>
  </nav>
  <RouterView />
</template>`,
    },
    {
      name: "Login.vue",
      code: `<script setup lang="ts">
import { isLoggedIn } from './session'
</script>

<template>
  <h2>ログインのページ</h2>
  <button @click="isLoggedIn = true">ログインする</button>
  <p v-if="isLoggedIn">ログインしました</p>
</template>`,
    },
    {
      name: "MyPage.vue",
      code: `<template>
  <h2>マイページ</h2>
</template>`,
    },
    {
      name: "session.ts",
      code: `import { ref } from 'vue'

export const isLoggedIn = ref(false)`,
    },
    { name: "main.ts", code: MAIN },
  ],
  answer: {
    "router.ts": `import { createMemoryHistory, createRouter } from 'vue-router'
import Login from './Login.vue'
import MyPage from './MyPage.vue'
import { isLoggedIn } from './session'

export const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/', component: Login },
    { path: '/mypage', component: MyPage, meta: { requiresAuth: true } },
  ],
})

router.beforeEach((to) => {
  if (to.meta.requiresAuth && !isLoggedIn.value) {
    return '/'
  }
})`,
  },
  hints: [
    "すべての遷移の直前に動く、ルーターの登録用の関数",
    "ガードから行き先の文字列を返すと、そこへ送られる。ログインのページのパスを書く",
  ],
  checks: [
    {
      name: "ログインせずに開くと、ログインのページにとどまる",
      steps: [
        { click: "マイページを開く" },
        { wait: 30 },
        { see: "ログインのページ" },
        { count: "h2", is: 1 },
      ],
    },
    {
      name: "ログインしてから開くと、マイページが出る",
      steps: [
        { click: "ログインする" },
        { click: "マイページを開く" },
        { wait: 30 },
        { see: "マイページ", in: "css=h2" },
      ],
    },
  ],
};
