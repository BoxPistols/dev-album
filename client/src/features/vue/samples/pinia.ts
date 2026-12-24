import type { VueExercise, VueSample } from "../core/types";

const MAIN = `import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'

createApp(App).use(createPinia()).mount('#app')`;

export const piniaSample: VueSample = {
  id: "pinia",
  title: "離れた2つの部品が、同じカートを見る",
  lead: "商品の一覧とカートの表示は、親子ではない別々の部品です。どちらも`cart.ts`のストアを呼び、同じ中身を読み書きします。",
  files: [
    {
      name: "cart.ts",
      code: `import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export const useCartStore = defineStore('cart', () => {
  // state
  const items = ref<{ name: string; price: number }[]>([])
  // getters
  const count = computed(() => items.value.length)
  const total = computed(() =>
    items.value.reduce((sum, item) => sum + item.price, 0),
  )
  // actions
  function add(name: string, price: number) {
    items.value.push({ name, price })
  }

  return { items, count, total, add }
})`,
    },
    {
      name: "CartBadge.vue",
      code: `<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useCartStore } from './cart'

const cart = useCartStore()
const { count, total } = storeToRefs(cart)
</script>

<template>
  <p>カート: {{ count }}点 / {{ total }}円</p>
</template>`,
    },
    {
      name: "ProductList.vue",
      code: `<script setup lang="ts">
import { useCartStore } from './cart'

const cart = useCartStore()
</script>

<template>
  <button @click="cart.add('ノート', 300)">ノートを入れる</button>
  <button @click="cart.add('ペン', 150)">ペンを入れる</button>
</template>`,
    },
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import CartBadge from './CartBadge.vue'
import ProductList from './ProductList.vue'
</script>

<template>
  <CartBadge />
  <hr />
  <ProductList />
</template>`,
    },
    { name: "main.ts", code: MAIN },
  ],
  readOnly: ["main.ts"],
  missions: [
    {
      id: "add",
      text: "「ノートを入れる」と「ペンを入れる」を押す。別の部品のカートの表示が変わる",
      done: ({ text }) => /カート: [2-9]点/.test(text),
      solve: [{ click: "ノートを入れる" }, { click: "ペンを入れる" }],
    },
    {
      id: "getter",
      text: "`cart.ts`の`sum + item.price`を`sum + item.price * 0.9`に変えて、商品を入れる。計算を直すのは、ストアの1か所だけ",
      done: ({ healthy, code, text }) =>
        healthy &&
        /item\.price\s*\*\s*0\.9/.test(code["cart.ts"]) &&
        /カート: [1-9]/.test(text),
      solve: [
        {
          edit: "cart.ts",
          find: "sum + item.price",
          to: "sum + item.price * 0.9",
        },
        { click: "ノートを入れる" },
      ],
    },
    {
      id: "refs",
      text: "`CartBadge.vue`の`storeToRefs(cart)`を`cart`に変えて、商品を入れる。つながりが切れ、0点のまま動かない",
      done: ({ healthy, code, clicks, text }) =>
        healthy &&
        clicks > 0 &&
        /const\s*\{[^}]+\}\s*=\s*cart\s*$/m.test(code["CartBadge.vue"]) &&
        text.includes("カート: 0点"),
      solve: [
        { edit: "CartBadge.vue", find: "storeToRefs(cart)", to: "cart" },
        { click: "ノートを入れる" },
      ],
    },
  ],
  note: "Pinia 4で動かしています。ストアの中身はこの枠を動かしている間だけ残り、コードを書き換えるとはじめに戻ります。",
};

export const piniaExercise: VueExercise = {
  id: "pinia-blank",
  title: "お気に入りの数を、ストアに置く",
  description:
    "ヘッダーと記事の両方から使う「お気に入り」のストアを仕上げます。`___`は、定義・公開・取り出し方の3か所です。",
  files: [
    {
      name: "favorite.ts",
      code: `import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useFavoriteStore = ___('favorite', () => {
  const count = ref(0)

  function add() {
    count.value++
  }

  return { count, ___ }
})`,
    },
    {
      name: "Header.vue",
      code: `<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useFavoriteStore } from './favorite'

const { count } = ___(useFavoriteStore())
</script>

<template>
  <header>お気に入り: {{ count }}件</header>
</template>`,
    },
    {
      name: "App.vue",
      code: `<script setup lang="ts">
import Header from './Header.vue'
import { useFavoriteStore } from './favorite'

const favorite = useFavoriteStore()
</script>

<template>
  <Header />
  <button @click="favorite.add()">この記事を追加</button>
</template>`,
    },
    { name: "main.ts", code: MAIN },
  ],
  answer: {
    "favorite.ts": `import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useFavoriteStore = defineStore('favorite', () => {
  const count = ref(0)

  function add() {
    count.value++
  }

  return { count, add }
})`,
    "Header.vue": `<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useFavoriteStore } from './favorite'

const { count } = storeToRefs(useFavoriteStore())
</script>

<template>
  <header>お気に入り: {{ count }}件</header>
</template>`,
  },
  hints: [
    "ストアに名前と中身を付ける、Piniaの関数",
    "`App.vue`が`favorite.add()`と呼んでいる。returnに書いたものだけが、外から使える",
    "つながりを保ったまま、分割代入できる形に変える関数",
  ],
  checks: [
    { name: "はじめは0件", steps: [{ see: "お気に入り: 0件" }] },
    {
      name: "2回押すと、離れたヘッダーも2件になる",
      steps: [
        { click: "この記事を追加", times: 2 },
        { see: "お気に入り: 2件" },
      ],
    },
  ],
};
