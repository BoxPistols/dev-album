import type { Problem } from "./types";

type Explained = Pick<Problem, "kind" | "title" | "hint" | "message">;

interface Rule {
  pattern: RegExp;
  title: (match: RegExpMatchArray) => string;
  hint?: (match: RegExpMatchArray) => string;
}

/**
 * templateの式に全角の記号が混ざると、変換は通り、変換後のコードを読み込むところで止まる。
 * 文言はブラウザごとに違う（Chromeは前にFailed to execute 'appendChild'と付ける）
 */
const BROKEN_OUTPUT =
  /(Invalid or unexpected token|missing \) after argument list|illegal character|Failed to execute 'appendChild')/;

const RULES: Rule[] = [
  // ── 変換のとき ──
  {
    pattern: /Element is missing end tag/,
    title: () => "閉じるタグが足りません",
    hint: () =>
      "この行で開いたタグに、対になる</タグ名>があるかを見ます。<script>・<template>・<style>の閉じ忘れでも出ます",
  },
  {
    pattern: /Invalid end tag/,
    title: () => "対になる開始タグの無い、閉じるタグがあります",
    hint: () => "余分な</タグ名>を消すか、開始タグの名前をそろえます",
  },
  {
    pattern: /Interpolation end sign was not found/,
    title: () => "{{ を閉じる }} が見つかりません",
    hint: () => "波かっこは2つずつで対にします",
  },
  {
    pattern:
      /Attribute name cannot contain|Illegal '\/' in tags|Unquoted attribute value|Whitespace was expected|Attribute value was expected/,
    title: () => "タグの属性の書き方が崩れています",
    hint: () => '引用符（"）の閉じ忘れや、属性どうしの間の空白を見ます',
  },
  {
    pattern: /Unexpected EOF in tag/,
    title: () => "タグの途中で、ファイルが終わっています",
    hint: () => '属性の引用符（"）か、タグの終わりの>が抜けていないかを見ます',
  },
  {
    pattern: /At least one <template> or <script> is required/,
    title: () => "<template>も<script>もありません",
    hint: () =>
      "どちらか1つは要ります。編集欄の上のボタンで、はじめのコードに戻せます",
  },
  {
    pattern: /cannot contain ES module exports/,
    title: () => "<script setup>の中に、exportがあります",
    hint: () =>
      "exportを消します。ここで作った変数や関数は、書くだけでtemplateから使えます",
  },
  {
    pattern: /Duplicate attribute/,
    title: () => "同じ属性が2回書かれています",
    hint: () => "片方を消すか、1つにまとめます",
  },
  {
    pattern: /v-else\/v-else-if has no adjacent v-if/,
    title: () => "v-elseの直前に、v-ifの要素がありません",
    hint: () =>
      "v-ifの要素のすぐ次に置きます。間にほかの要素があると、対になりません",
  },
  {
    pattern: /v-for has invalid expression|v-for is missing expression/,
    title: () => "v-forの書き方が崩れています",
    hint: () => 'v-for="item in items"の形で書きます',
  },
  {
    pattern: /v-(if|else-if|show|model|on|bind).* is missing expression/,
    title: (match) => `v-${match[1]}に渡す式がありません`,
    hint: () => '="…"の中に、変数名や式を書きます',
  },
  {
    pattern: /v-model can only be used on/,
    title: () => "v-modelを付けられない要素に付いています",
    hint: () => "input・textarea・selectか、defineModelを持つ部品に付けます",
  },
  {
    pattern: /v-model cannot be used on a (const|prop)/,
    title: () => "v-modelの相手が、書き換えられない値です",
    hint: () => "refで作った変数を渡します",
  },
  {
    pattern: /Error parsing JavaScript expression/,
    title: () => "templateに書いた式を読み取れません",
    hint: () =>
      "{{ }}や属性に書けるのは、値になる式1つだけです。かっこや引用符の対、書きかけの演算子を見ます",
  },
  {
    pattern: /Identifier '(.+?)' has already been declared/,
    title: (match) => `${match[1]}という名前が、2回宣言されています`,
    hint: () => "片方の名前を変えるか、消します",
  },
  {
    pattern: /Unterminated string/,
    title: () => "文字列の引用符が閉じていません",
    hint: () => "'や\"が、行の中で対になっているかを見ます",
  },
  {
    pattern: /Unterminated template/,
    title: () => "テンプレート文字列の`が閉じていません",
    hint: () => "`で始めた文字列を、`で閉じます",
  },
  {
    pattern: /Unresolvable type reference/,
    title: () => "definePropsなどに渡した型が、見つかりません",
    hint: () => "同じファイルの中にinterfaceかtypeで書きます",
  },
  {
    pattern:
      /`?(defineProps|defineEmits|defineModel)\(?\)?`?.*(duplicate|locally declared)/,
    title: (match) => `${match[1]}の使い方に誤りがあります`,
    hint: () =>
      "1つのファイルで呼ぶのは1回だけです（defineModelは名前ごとに1回）",
  },
  // 全角の英数字と記号。日本語の文字は、引用符の外に書かれたもの
  {
    pattern: /Unexpected character '([\u2018\u2019\u201c\u201d\uff01-\uff5e])'/,
    title: (match) => `全角の${match[1]}が、コードの中にあります`,
    hint: () => "日本語入力を切って、半角で書き直します",
  },
  {
    pattern:
      /Unexpected keyword|Unexpected token|Missing semicolon|Unexpected reserved word|Expecting|Unexpected character/,
    title: () => "コードの書き方が崩れています",
    hint: () => "この行か、すぐ上の行の、かっこ・カンマ・引用符の対を見ます",
  },
  // ── <style>の変換 ──
  {
    pattern: /Unclosed block/,
    title: () => "CSSの{に、対になる}がありません",
    hint: () => "この行の{から始まる宣言の終わりに、}を書きます",
  },
  {
    pattern: /^Unexpected }$/,
    title: () => "CSSの}が、1つ多くあります",
    hint: () => "余分な}を消します",
  },
  {
    pattern: /Unclosed (comment|string|bracket)/,
    title: (match) =>
      ({
        comment: "CSSのコメントが閉じていません",
        string: "CSSの引用符が閉じていません",
        bracket: "CSSのかっこが閉じていません",
      })[match[1]] ?? "CSSの書き方が崩れています",
    hint: () => "開いたものと同じ数だけ、閉じる記号を書きます",
  },
  {
    pattern: /Unknown word|Missed semicolon|Double colon/,
    title: () => "CSSの書き方が崩れています",
    hint: () =>
      "宣言は「color: red;」の形で書きます。:と;があるか、半角かを見ます",
  },
  {
    pattern: /^CSS selector: /,
    title: () => "CSSのセレクタ（{の前）を読み取れません",
    hint: () =>
      "{の前に、対象の要素やクラスの名前を書きます。コメントは/* */で囲みます",
  },
  {
    pattern: /Cannot find module '(.+?)'/,
    title: (match) => `${match[1]}というファイルが、この欄にありません`,
    hint: () => "上のタブに並んでいるファイルの名前と、つづりをそろえます",
  },
  {
    pattern: /Cannot find package '(.+?)'/,
    title: (match) => `${match[1]}は、この欄では使えません`,
    hint: () =>
      "ここで読み込めるのは、vue・vue-router・piniaと、タブに並んだファイルです",
  },
  // ── 動かしているとき ──
  {
    pattern: BROKEN_OUTPUT,
    title: () => "templateに書いた式を読み取れません",
    hint: () =>
      "{{ }}や属性の中に、全角の記号や引用符が混ざっていないかを見ます",
  },
  {
    pattern: /___ is not defined|Property "___" was accessed/,
    title: () => "空欄（___）が残っています",
    hint: () => "___の代わりに、答えのコードを書きます",
  },
  {
    pattern:
      /Assignment to constant variable|invalid assignment to const|Attempted to assign to readonly property/,
    title: () => "constで宣言した名前に、値を入れ直しています",
    hint: () =>
      "refの中身を変えるときは、count.value++のように.valueに書き込みます",
  },
  {
    pattern:
      /(?:Property|Can't find variable:?) "?([$\w]+)"? was accessed during render but is not defined/,
    title: (match) => `templateで使っている${match[1]}が、scriptにありません`,
    hint: () => "つづりが同じか、<script setup>の中で宣言しているかを見ます",
  },
  {
    pattern: /^([$\w]+) is not defined|Can't find variable: ([$\w]+)/,
    title: (match) =>
      `${match[1] ?? match[2]}が、宣言も読み込みもされていません`,
    hint: (match) =>
      /^(ref|reactive|computed|watch|watchEffect|onMounted|onUnmounted|provide|inject|toRefs|useId|useTemplateRef)$/.test(
        match[1] ?? match[2],
      )
        ? `import { ${match[1] ?? match[2]} } from 'vue'を足します`
        : "つづりが同じか、使う前に宣言しているかを見ます",
  },
  {
    pattern:
      /Cannot (?:read|set) propert(?:y|ies) of (undefined|null)(?: \((?:reading|setting) '(.+?)'\))?/,
    title: (match) =>
      match[2]
        ? `中身の無い値（${match[1]}）から、${match[2]}を読もうとしています`
        : `中身の無い値（${match[1]}）の中を読もうとしています`,
    hint: () =>
      "値が入る前に使っていないか、.valueの有無が合っているかを見ます",
  },
  {
    pattern: /(\S+) is not a function/,
    title: (match) => `${match[1]}は、関数として呼べません`,
    hint: () => "つづりと、()を付ける相手を見ます",
  },
  {
    pattern: /(\S+) is not iterable/,
    title: (match) => `${match[1]}は、配列のように順に取り出せません`,
    hint: () => "配列かどうか、.valueが要る値かどうかを見ます",
  },
  {
    pattern: /Wrong type passed as event handler to on([A-Z]\w*)/,
    title: (match) => `on${match[1]}="…"の書き方では、関数が渡りません`,
    hint: (match) =>
      `Vueでは@${match[1][0].toLowerCase()}${match[1].slice(1)}="…"と書きます`,
  },
  {
    pattern: /Failed to resolve component: ([\w-]+)/,
    title: (match) => `<${match[1]}>という部品が見つかりません`,
    hint: () => "importしているか、タグの名前とそろっているかを見ます",
  },
  {
    pattern: /Failed to resolve directive: ([\w-]+)/,
    title: (match) => `v-${match[1]}という命令は、Vueにありません`,
    hint: () => "つづりを見ます（v-if・v-for・v-model・v-showなど）",
  },
  {
    pattern: /Maximum recursive updates exceeded/,
    title: () => "更新が更新を呼び、止まらなくなっています",
    hint: () =>
      "watchやonUpdatedの中で、見張っている値そのものを書き換えていないかを見ます（Vueが途中で止めました）",
  },
  {
    pattern: /Missing required prop: "(.+?)"/,
    title: (match) => `部品に要る${match[1]}が、渡されていません`,
    hint: (match) => `使う側のタグに、${match[1]}="…"を書きます`,
  },
  {
    pattern:
      /Invalid prop: type check failed for prop "(.+?)"\. Expected (\w+)[^,]*, got (\w+)/,
    title: (match) =>
      `${match[1]}に渡した値の種類が違います（求める型は${match[2]}、届いたのは${match[3]}）`,
    hint: (match) =>
      `数や真偽値を渡すときは、:${match[1]}="…"のように先頭に:を付けます`,
  },
  {
    pattern:
      /Set operation on key "(.+?)" failed: target is readonly|Attempting to mutate prop/,
    title: () => "読み取り専用の値に書き込もうとしました",
    hint: () =>
      "propsやreadonlyの値は、受け取った側からは変えられません。持ち主に知らせて変えてもらいます",
  },
  {
    pattern: /Write operation failed: computed value is readonly/,
    title: () => "computedの値は、直接は書き換えられません",
    hint: () => "元になっているrefのほうを変えます",
  },
  {
    pattern: /injection "(.+?)" not found/,
    title: (match) => `inject('${match[1]}')に合うprovideがありません`,
    hint: () => "provideとinjectのキーのつづりをそろえます",
  },
  {
    pattern: /No match found for location "(.+?)"/,
    title: (match) => `${match[1]}に合うルートがありません`,
    hint: () => "routesのpathのつづりを見ます",
  },
  {
    pattern: /Component is missing template or render function/,
    title: () => "部品に<template>がありません",
    hint: () => "<template>…</template>を書きます",
  },
  {
    pattern: /getActivePinia|no active Pinia/i,
    title: () => "Piniaを登録する前に、ストアを使っています",
    hint: () => "main.tsでapp.use(createPinia())を先に呼びます",
  },
];

/** 変換で付いた名前（`(0 , _vue.ref)`や`exports.router`）を、書いたとおりの名前に戻す */
const writtenNames = (message: string) =>
  message
    .replace(/\(0 ?, ?_\w+\.([$\w]+)\)/g, "$1")
    .replace(/\bexports\.(?=[$\w])/g, "");

/** 英語のメッセージに、何が起きたか・どこを見るかを日本語で添える */
export function explain(message: string, kind: Problem["kind"]): Explained {
  const text = writtenNames(message)
    .replace(/^Uncaught (?:\(in promise\) )?/, "")
    .replace(/^Failed to execute 'appendChild' on 'Node': /, "")
    .replace(/^\[Vue warn\]:?\s*/, "")
    .trim();
  for (const rule of RULES) {
    const match = text.match(rule.pattern);
    if (match) {
      return {
        kind,
        title: rule.title(match),
        hint: rule.hint?.(match),
        message: text,
      };
    }
  }
  return {
    kind,
    title:
      kind === "compile"
        ? "コードを変換できませんでした"
        : kind === "runtime"
          ? "動かしている途中で止まりました"
          : "Vueから注意が出ています",
    message: text,
  };
}

/** 全角の英数字と記号、丸い引用符 */
const FULL_WIDTH = "\\uff01-\\uff5e\\u2018\\u2019\\u201c\\u201d";

const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const kebabCase = (name: string) =>
  name.replace(/\B([A-Z])/g, "-$1").toLowerCase();

interface Clue {
  message: RegExp;
  /** 書いたコードの中で、その行にあるはずの形 */
  written: (name: string) => string;
  /** templateより前（scriptの中）も探す */
  anywhere?: boolean;
}

// Vueの注意には行番号が付いてこないので、出てくる名前を手がかりに探す
const CLUES: Clue[] = [
  {
    message: BROKEN_OUTPUT,
    written: () =>
      `\\{\\{[^'"\`}]*[${FULL_WIDTH}]|=[${FULL_WIDTH}]|\\s(?::|@|v-)[\\w:.-]+="[^"']*[${FULL_WIDTH}]`,
  },
  {
    message:
      /Property "([$\w]+)" was accessed|resolve component: ([\w-]+)|resolve directive: ([\w-]+)/,
    written: (name) => `(?:^|[^\\w$])${escapeRegExp(name)}(?:$|[^\\w$])`,
  },
  {
    message: /Invalid prop: type check failed for prop "(.+?)"/,
    written: (name) =>
      `[\\s:](?:${escapeRegExp(name)}|${escapeRegExp(kebabCase(name))})(?:=|[\\s/>]|$)`,
  },
  {
    message: /Wrong type passed as event handler to (on[A-Z]\w*)/,
    written: (name) => `\\s${name}=`,
  },
  {
    message: /injection "(.+?)" not found/,
    written: (name) => `inject\\b.*['"\`]${escapeRegExp(name)}['"\`]`,
    anywhere: true,
  },
  {
    message: /No match found for location with path "(.+?)"/,
    written: (path) => `['"\`]${escapeRegExp(path)}['"\`]`,
    anywhere: true,
  },
];

const templateStart = (lines: readonly string[]) =>
  Math.max(
    lines.findIndex((line) => line.startsWith("<template")),
    0,
  );

/** 注意に出てくる名前が、書いたコードのどの行にあるかを探す */
export function lineOfName(code: string, message: string): number | undefined {
  const lines = code.split("\n");
  for (const { message: pattern, written, anywhere } of CLUES) {
    const name = message.match(pattern)?.slice(1).find(Boolean);
    if (!name) continue;
    const start = anywhere ? 0 : templateStart(lines);
    const target = new RegExp(written(name));
    const index = lines.findIndex((line, i) => i >= start && target.test(line));
    return index < 0 ? undefined : index + 1;
  }
  return undefined;
}

/** 引用符の閉じていない行。閉じ忘れると、エラーの場所はファイルの終わりになる */
export function lineOfOpenQuote(code: string): number | undefined {
  const lines = code.split("\n");
  const start = templateStart(lines);
  const index = lines.findIndex(
    (line, i) => i >= start && line.split('"').length % 2 === 0,
  );
  return index < 0 ? undefined : index + 1;
}
