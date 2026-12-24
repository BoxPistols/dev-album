import type { VueExercise, VueSample } from "../core/types";

export const whatIsNuxtSample: VueSample = {
  id: "what-is-nuxt",
  title: "模擬: importを書かずに動く",
  lead: "Nuxtは、使っている名前を見て、足りないimportを補います。どのファイルにも`import`はありません。枠が足したimportは、下に出ます。",
  nuxt: true,
  files: [
    {
      name: "app.vue",
      code: `<script setup lang="ts">
const { count, add } = useCounter()
const message = computed(() => count.value + '回押しました')
</script>

<template>
  <AppHeader title="Nuxtの画面" />
  <p>{{ message }}</p>
  <button @click="add">押す</button>
</template>`,
    },
    {
      name: "components/AppHeader.vue",
      code: `<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <header>
    <h2>{{ title }}</h2>
  </header>
</template>`,
    },
    {
      name: "composables/useCounter.ts",
      code: `export function useCounter() {
  const count = ref(0)

  function add() {
    count.value++
  }

  return { count, add }
}`,
    },
  ],
  missions: [
    {
      id: "press",
      text: "「押す」を押して、importの無いコードが動くことを確かめる",
      done: ({ text }) => /[1-9]\d*回押しました/.test(text),
      solve: [{ click: "押す" }],
    },
    {
      id: "component",
      text: '`app.vue`に`<AppHeader title="2つ目" />`を足す。`components/`の部品は、何度でもそのまま使える',
      done: ({ healthy, first }) =>
        healthy && (first.html.match(/<header/g)?.length ?? 0) >= 2,
      solve: [
        {
          edit: "app.vue",
          find: '<AppHeader title="Nuxtの画面" />',
          to: '<AppHeader title="Nuxtの画面" />\n  <AppHeader title="2つ目" />',
        },
      ],
    },
    {
      id: "rename",
      text: "`composables/useCounter.ts`の関数の名前だけを`useCount`に変える。`app.vue`が呼ぶ名前と合わなくなり、止まる",
      done: ({ seenProblems }) =>
        seenProblems.some((title) => title.startsWith("useCounterが")),
      solve: [
        {
          edit: "composables/useCounter.ts",
          find: "function useCounter",
          to: "function useCount",
        },
      ],
    },
  ],
  note: "模擬です。この枠は、このマニュアルで使う名前だけを調べて、動かす前にimportを足します。本物のNuxtは、開発サーバーとビルドの途中で同じことをし、補完のための型も作ります。Nuxt 4では、`components/`と`composables/`は`app/`の中に置きます。",
};

export const dataFetchingSample: VueSample = {
  id: "data-fetching",
  title: "模擬: useFetchの、待つ・届く・失敗する",
  lead: "`useFetch`が返す`status`は、取得が進むにつれて変わります。取得先の`server/api/members.get.ts`も書き換えられます。",
  nuxt: true,
  files: [
    {
      name: "app.vue",
      code: `<script setup lang="ts">
const q = ref('')
// awaitを付けないと、待っている間もすぐ描かれる
const { data, status, error, refresh } = useFetch('/api/members', {
  query: { q },
})
</script>

<template>
  <label>名前で絞り込む <input v-model="q" /></label>
  <p>status: {{ status }}</p>

  <p v-if="status === 'pending'">読み込み中…</p>
  <p v-else-if="error">失敗しました（{{ error.statusCode }}）</p>
  <ul v-else>
    <li v-for="name in data" :key="name">{{ name }}</li>
  </ul>

  <button @click="refresh()">もう一度取る</button>
</template>`,
    },
    {
      name: "server/api/members.get.ts",
      code: `export default defineEventHandler((event) => {
  const { q = '' } = getQuery(event)
  const members = ['Aoi', 'Ren', 'Mei']

  return members.filter((name) => name.includes(q))
})`,
    },
  ],
  missions: [
    {
      id: "refresh",
      text: "「もう一度取る」を押す。`pending`になり、届くと`success`に変わる",
      done: ({ clicks, text }) =>
        clicks > 0 && text.includes("status: success"),
      solve: [{ wait: 800 }, { click: "もう一度取る" }, { wait: 800 }],
    },
    {
      id: "query",
      text: "絞り込みの欄に`A`と打つ。`query`に渡した`q`が変わり、自動で取り直す",
      done: ({ inputs, text }) =>
        inputs > 0 &&
        text.includes("status: success") &&
        text.includes("Aoi") &&
        !text.includes("Ren"),
      solve: [{ wait: 800 }, { type: "css=input", text: "A" }, { wait: 800 }],
    },
    {
      id: "error",
      text: "`members.get.ts`の`return`の上に`throw createError({ statusCode: 503 })`を足す。`error`になり、画面が替わる",
      done: ({ text }) => text.includes("失敗しました"),
      solve: [
        {
          edit: "server/api/members.get.ts",
          find: "  return",
          to: "  throw createError({ statusCode: 503 })\n  return",
        },
        { wait: 800 },
      ],
    },
    {
      id: "idle",
      text: "`query: { q },`の下に`immediate: false,`を足す。取りに行かず、`idle`のまま待つ",
      done: ({ healthy, first }) =>
        healthy && first.text.includes("status: idle"),
      solve: [
        {
          edit: "app.vue",
          find: "query: { q },",
          to: "query: { q },\n  immediate: false,",
        },
      ],
    },
  ],
  note: "模擬です。サーバーは立てず、`server/api/`のファイルをこの枠の中で呼び、0.7秒待ってから結果を返します。本物のNuxtは、最初の表示ではサーバーが先に取得を済ませ、結果をHTMLといっしょに届けます。",
};

export const dataFetchingExercise: VueExercise = {
  id: "data-fetching-blank",
  title: "模擬: ニュースを取って、並べる",
  description:
    "`/api/news`から取った一覧を出します。取得の関数と、待っている間・届いたあとの書き分けを`___`に書きます。",
  nuxt: true,
  files: [
    {
      name: "app.vue",
      code: `<script setup lang="ts">
const { data, status } = ___('/api/news')
</script>

<template>
  <p v-if="status === '___'">読み込み中…</p>
  <ul v-else>
    <li v-for="item in ___" :key="item.id">{{ item.title }}</li>
  </ul>
</template>`,
    },
    {
      name: "server/api/news.get.ts",
      code: `export default defineEventHandler(() => {
  return [
    { id: 1, title: '新しい店舗' },
    { id: 2, title: '夏の営業時間' },
  ]
})`,
    },
  ],
  answer: {
    "app.vue": `<script setup lang="ts">
const { data, status } = useFetch('/api/news')
</script>

<template>
  <p v-if="status === 'pending'">読み込み中…</p>
  <ul v-else>
    <li v-for="item in data" :key="item.id">{{ item.title }}</li>
  </ul>
</template>`,
  },
  hints: [
    "ページを表示するときのデータ取得に使う、Nuxtの関数",
    "`status`は、`idle`・`pending`・`success`・`error`のどれか",
    "取った中身は`data`に入る。templateでは`.value`が要らない",
  ],
  checks: [
    {
      name: "取っている間は「読み込み中…」が出る",
      steps: [{ see: "読み込み中…" }, { count: "li", is: 0 }],
    },
    {
      name: "届いたら、2件が並ぶ",
      steps: [
        { wait: 1000 },
        { count: "li", is: 2 },
        { see: "夏の営業時間" },
        { notSee: "読み込み中…" },
      ],
    },
  ],
  note: "模擬です。取得先は、この枠の中で動いています。",
};

export const serverApiSample: VueSample = {
  id: "server-api",
  title: "模擬: ファイルを置くと、APIになる",
  lead: "`server/api/orders.post.ts`は、`POST /api/orders`を受け持ちます。画面から送って、応答と「コンソール」の記録を見ます。",
  nuxt: true,
  files: [
    {
      name: "server/api/orders.post.ts",
      code: `export default defineEventHandler(async (event) => {
  const body = await readBody<{ name?: string }>(event)

  if (!body?.name) {
    throw createError({
      statusCode: 400,
      statusMessage: 'name is required',
    })
  }

  setResponseStatus(event, 201)
  return { id: 1, name: body.name }
})`,
    },
    {
      name: "app.vue",
      code: `<script setup lang="ts">
const name = ref('')
const result = ref('まだ送っていません')

async function send() {
  result.value = '送信中…'
  try {
    const order = await $fetch('/api/orders', {
      method: 'POST',
      body: { name: name.value },
    })
    result.value = JSON.stringify(order)
  } catch (error) {
    result.value = (error as Error).message
  }
}
</script>

<template>
  <label>品名 <input v-model="name" /></label>
  <button @click="send">注文を送る</button>
  <p>応答: {{ result }}</p>
</template>`,
    },
  ],
  missions: [
    {
      id: "empty",
      text: "品名を空のまま送る。サーバー側の検査に当たり、`400`が返る",
      done: ({ text }) => /応答: .*400/.test(text),
      solve: [{ click: "注文を送る" }, { wait: 800 }],
    },
    {
      id: "created",
      text: "品名を書いて送る。`return`した値が、そのままJSONで届く",
      done: ({ text }) => /応答: \{"id":/.test(text),
      solve: [
        { type: "css=input", text: "ノート" },
        { click: "注文を送る" },
        { wait: 800 },
      ],
    },
    {
      id: "field",
      text: "`return`に`status: '受付済み'`を足して送る。応答の項目が増える",
      done: ({ text }) => /応答: \{.*"(?!id"|name")\w+":/.test(text),
      solve: [
        {
          edit: "server/api/orders.post.ts",
          find: "name: body.name }",
          to: "name: body.name, status: '受付済み' }",
        },
        { type: "css=input", text: "ノート" },
        { click: "注文を送る" },
        { wait: 800 },
      ],
    },
  ],
  note: "模擬です。サーバーは立てず、ファイル名からメソッドとURLを決めて、この枠の中で呼びます。通信は起きないので、開発者ツールの「ネットワーク」には出ません。",
};

export const serverApiExercise: VueExercise = {
  id: "server-api-blank",
  title: "模擬: 税込の金額を返すAPI",
  description:
    "`/api/price?amount=1000`と呼ぶと、税込の金額を返すAPIです。`___`を、ハンドラの定義・クエリの読み取り・エラーの作成に書き換えます。",
  nuxt: true,
  files: [
    {
      name: "server/api/price.get.ts",
      code: `export default ___((event) => {
  const { amount } = ___(event)
  const price = Number(amount)

  if (Number.isNaN(price)) {
    throw ___({ statusCode: 400, statusMessage: 'amount must be a number' })
  }

  return { total: Math.round(price * 1.1) }
})`,
    },
    {
      name: "app.vue",
      code: `<script setup lang="ts">
const amount = ref('1000')
const result = ref('')

async function calculate() {
  try {
    const { total } = await $fetch('/api/price', {
      query: { amount: amount.value },
    })
    result.value = '税込' + total + '円'
  } catch (error) {
    result.value = '止まりました: ' + error.statusCode
  }
}
</script>

<template>
  <label>税抜 <input v-model="amount" /></label>
  <button @click="calculate">計算する</button>
  <p>{{ result }}</p>
</template>`,
    },
  ],
  answer: {
    "server/api/price.get.ts": `export default defineEventHandler((event) => {
  const { amount } = getQuery(event)
  const price = Number(amount)

  if (Number.isNaN(price)) {
    throw createError({ statusCode: 400, statusMessage: 'amount must be a number' })
  }

  return { total: Math.round(price * 1.1) }
})`,
  },
  hints: [
    "`server/`の中の関数は、この関数で包んで`export default`する",
    "URLの`?`より後ろを読む関数。`event`を渡す",
    "状態コードを付けたエラーを作る関数",
  ],
  checks: [
    {
      name: "1000を送ると、税込1100円が返る",
      steps: [{ click: "計算する" }, { wait: 900 }, { see: "税込1100円" }],
    },
    {
      name: "数字でない値を送ると、400で止まる",
      steps: [
        { type: "css=input", text: "せん" },
        { click: "計算する" },
        { wait: 900 },
        { see: "止まりました: 400" },
      ],
    },
  ],
  note: "模擬です。APIは、この枠の中で動いています。",
};
