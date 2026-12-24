import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { readVendor } from "../testing/harness";
import {
  addAutoImports,
  componentNameOf,
  findAutoImports,
  importLine,
} from "./auto-import";
import { readOutcome, reasonsOf } from "./check-results";
import { hasBlank, lineFromCodeFrame, renameModuleClasses } from "./compile";
import { indent } from "./editing";
import { explain, lineOfName, lineOfOpenQuote } from "./explain";
import { formatHtml } from "./format-html";
import {
  buildVuePreviewHtml,
  VENDOR,
  VUE_PREVIEW_CSP,
  VUE_PREVIEW_SANDBOX,
} from "./preview-html";
import {
  INITIAL_PREVIEW,
  previewReducer,
  readablePath,
  type Frame,
  type PreviewAction,
} from "./preview-state";
import { decodeLineMap, originalLine } from "./source-map";
import type { FrameMessage } from "./types";

const APP = { modules: [], css: [], lineMaps: {} };

describe("自前で配るファイル", () => {
  it.each(Object.entries(VENDOR))(
    "%sの名前のハッシュが、中身と合っている",
    (_, { file, version }) => {
      const contents = readVendor(file);
      const hash = createHash("sha256").update(contents).digest("hex");
      expect(file).toContain(`-${version}.${hash.slice(0, 8)}.min.js`);
    },
  );

  it.each(Object.values(VENDOR))(
    "$fileに、ライセンスの表記がある",
    ({ file }) => {
      expect(readVendor(file).slice(0, 200)).toContain("MIT License");
    },
  );

  it("変換プログラムのバージョンは、Vue本体とそろっている", () => {
    expect(VENDOR.compiler.version).toBe(VENDOR.vue.version);
  });
});

describe("枠のHTML", () => {
  const html = (code: string) =>
    buildVuePreviewHtml(
      { ...APP, modules: [{ name: "App.vue", code }] },
      { id: "a", isDark: false },
    );

  it("通信とevalと、よそのホストを許さない", () => {
    expect(VUE_PREVIEW_CSP).toContain("default-src 'none'");
    expect(VUE_PREVIEW_CSP).toContain("connect-src 'none'");
    expect(VUE_PREVIEW_CSP).toContain("form-action 'none'");
    expect(VUE_PREVIEW_CSP).not.toContain("unsafe-eval");
    expect(VUE_PREVIEW_CSP).not.toMatch(/https?:/);
  });

  it("新しいウィンドウや、親のページの移動を許さない", () => {
    expect(VUE_PREVIEW_SANDBOX).not.toMatch(/popups|top-navigation|modals/);
  });

  it("使うパッケージだけを読み込む", () => {
    expect(html("require('vue')")).not.toContain(VENDOR.pinia.file);
    expect(html("require('pinia')")).toContain(VENDOR.pinia.file);
    expect(html("require('vue-router')")).toContain(VENDOR.router.file);
  });

  it("コードの中の</script>で、タグが閉じない", () => {
    expect(html("'</script><b>'")).not.toContain("</script><b>");
  });
});

describe("間違いの説明", () => {
  it.each([
    ["Uncaught TypeError: Assignment to constant variable.", "const"],
    ["ref is not defined", "refが、宣言も読み込みもされていません"],
    [
      'Property "msg" was accessed during render but is not defined on instance.',
      "msg",
    ],
    ["Failed to resolve component: UserCard", "<UserCard>"],
    ["[Vue warn]: Failed to resolve directive: modl", "v-modl"],
    ['injection "theme" not found.', "inject('theme')"],
    ["Element is missing end tag.", "閉じるタグ"],
    ["(0 , _vue.reff) is not a function", "reffは"],
    ["exports.router.each is not a function", "router.eachは"],
  ])("%s", (message, title) => {
    expect(explain(message, "runtime").title).toContain(title);
  });

  it("読み込み忘れには、足す行を添える", () => {
    expect(explain("computed is not defined", "runtime").hint).toContain(
      "import { computed } from 'vue'",
    );
  });

  it("知らないメッセージは、そのまま残す", () => {
    expect(explain("Something else", "compile")).toEqual({
      kind: "compile",
      title: "コードを変換できませんでした",
      message: "Something else",
    });
  });

  it("名前を手がかりに、templateの行を探す", () => {
    const code =
      "<script setup>\nconst mes = 1\n</script>\n<template>\n  <p>{{ msg }}</p>\n</template>";
    expect(lineOfName(code, 'Property "msg" was accessed during render')).toBe(
      5,
    );
    expect(lineOfName(code, "ほかのメッセージ")).toBeUndefined();
  });

  it.each([
    ["<p>{{ a＋1 }}</p>", true],
    ["<p :class=“a”>b</p>", true],
    ['<p v-if="a＞1">b</p>', true],
    ["<p>{{ '（' }}（a）</p>", false],
  ])("templateの式に混ざった全角の行を探す: %s", (line, found) => {
    const code = `<template>\n  <h2>（題）</h2>\n  ${line}\n</template>`;
    expect(lineOfName(code, "Invalid or unexpected token")).toBe(
      found ? 3 : undefined,
    );
  });

  it("引用符の数が合わない行を探す", () => {
    const code =
      '<script setup>\nconst a = \'"\'\n</script>\n<template>\n  <p class="b">\n  <a href="/>\n</template>';
    expect(lineOfOpenQuote(code)).toBe(6);
    expect(lineOfOpenQuote('<template>\n  <p class="b" />')).toBeUndefined();
  });

  it("印が行の終わりから次の行へ続くときは、次の行を選ぶ", () => {
    expect(
      lineFromCodeFrame("だめ\n1  |  ab\n   |    ^\n2  |  cd\n   |  ^^"),
    ).toBe(2);
    expect(
      lineFromCodeFrame("だめ\n1  |  ab\n   |    ^\n2  |  cd\n   |  ^"),
    ).toBe(1);
  });

  it("コードの抜き書きから、印の付いた行を読む", () => {
    expect(
      lineFromCodeFrame("だめ\n\n2  |  a\n3  |  b\n   |  ^\n4  |  c"),
    ).toBe(3);
    expect(lineFromCodeFrame("だめ")).toBeUndefined();
  });
});

describe("答え合わせの理由", () => {
  const frame = { app: APP, files: [] };

  it("途中で止まった項目には、日本語の理由を付ける", () => {
    expect(
      readOutcome(frame, {
        name: "a",
        ok: false,
        error: { message: "exports.router.x is not a function" },
      }).detail,
    ).toBe("router.xは、関数として呼べません");
  });

  it("どの項目も同じ理由なら1つにまとめ、違うものは項目の名前を付ける", () => {
    const failed = (name: string, detail: string) => ({
      name,
      ok: false,
      detail,
    });
    expect(reasonsOf([failed("a", "x"), failed("b", "x")])).toEqual([
      { detail: "x" },
    ]);
    expect(
      reasonsOf([failed("a", "x"), { name: "b", ok: true }, failed("c", "y")]),
    ).toEqual([
      { name: "a", detail: "x" },
      { name: "c", detail: "y" },
    ]);
    expect(reasonsOf([{ name: "a", ok: true }])).toEqual([]);
  });
});

describe("行の対応", () => {
  it("変換後の行から、元の行を引く", () => {
    // 1行目は対応なし、2行目は元の3行目、3行目は対応なし、4行目は元の2行目
    const map = decodeLineMap(";AAEA;;AADA");
    expect(map).toEqual([0, 3, 0, 2]);
    expect(originalLine(map, 2)).toBe(3);
    expect(originalLine(map, 3)).toBe(3);
    expect(originalLine(map, 1)).toBeUndefined();
    expect(originalLine(undefined, 1)).toBeUndefined();
  });
});

describe("編集", () => {
  it("Tabで空白を2つ足し、Shift+Tabで減らす", () => {
    expect(indent({ code: "ab", start: 1, end: 1 }, false)).toEqual({
      code: "a  b",
      start: 3,
      end: 3,
    });
    expect(indent({ code: "a\n  b", start: 5, end: 5 }, true)).toEqual({
      code: "a\nb",
      start: 3,
      end: 3,
    });
    expect(indent({ code: "b", start: 1, end: 1 }, true)).toBeNull();
  });

  it("空欄は、ほかの文字とつながっていない___だけを数える", () => {
    const file = (code: string) => [{ name: "App.vue", code }];
    expect(hasBlank(file("const a = ___(1)"))).toBe(true);
    expect(hasBlank(file("a.___++"))).toBe(true);
    expect(hasBlank(file("const a__b = 1"))).toBe(false);
  });
});

describe("HTMLの見た目", () => {
  it("入れ子を字下げし、文字だけの要素は1行にまとめる", () => {
    expect(
      formatHtml("<ul><li>a</li><li><b>c</b></li></ul><input><p></p>"),
    ).toBe(
      "<ul>\n  <li>a</li>\n  <li>\n    <b>c</b>\n  </li>\n</ul>\n<input>\n<p></p>",
    );
  });

  it("v-ifが残す目印のコメントを消さない", () => {
    expect(formatHtml("<div><!--v-if--></div>")).toContain("<!--v-if-->");
  });
});

describe("style moduleのクラス名", () => {
  it("クラス名だけを変え、宣言の中の数は変えない", () => {
    expect(
      renameModuleClasses(".a .b:hover { margin: 0.5em .25em }", "12345678"),
    ).toEqual({
      css: "._a_12345 ._b_12345:hover { margin: 0.5em .25em }",
      names: { a: "_a_12345", b: "_b_12345" },
    });
  });
});

describe("自動importのまね", () => {
  const composable = {
    name: "composables/useCounter.ts",
    code: "export function useCounter() { return ref(0) }",
  };
  const button = {
    name: "components/base/Button.vue",
    code: "<template><button /></template>",
  };
  const app = {
    name: "app.vue",
    code: '<script setup lang="ts">\n// computedは使わない\nconst count = useCounter()\n</script>\n<template><BaseButton /></template>',
  };
  const files = [app, composable, button];

  it("使っている名前だけに、importを足す", () => {
    expect(findAutoImports(app, files).map(importLine)).toEqual([
      "import { useCounter } from './composables/useCounter'",
      "import BaseButton from './components/base/Button.vue'",
    ]);
    expect(findAutoImports(composable, files).map(importLine)).toEqual([
      "import { ref } from 'vue'",
    ]);
  });

  it("自分で書いたimportや宣言は、重ねて足さない", () => {
    const code = "import { ref } from 'vue'\nconst watch = ref(1)\nwatch.value";
    expect(findAutoImports({ name: "a.ts", code }, files)).toEqual([]);
  });

  it("足しても、行番号がずれない", () => {
    const lines = (code: string) => code.split("\n").length;
    expect(lines(addAutoImports(app, files).code)).toBe(lines(app.code));
  });

  it("フォルダ名も、部品の名前に入る", () => {
    expect(componentNameOf("components/base/foo-button.vue")).toBe(
      "BaseFooButton",
    );
  });
});

describe("プレビューの状態", () => {
  const frame = (id: string): Frame => ({ id, html: "", app: APP, files: [] });
  const snapshot = (text: string) => ({ text, html: "", clicks: 0, inputs: 0 });
  const send = (id: string, message: FrameMessage): PreviewAction => ({
    type: "message",
    id,
    message,
  });
  const play = (...actions: PreviewAction[]) =>
    actions.reduce(previewReducer, INITIAL_PREVIEW);
  const running = [
    { type: "start", frame: frame("a") },
    send("a", { type: "mounted", snapshot: snapshot("A") }),
  ] as const;

  it("動いたと分かるまで、前の枠を見せ続ける", () => {
    const waiting = play(...running, { type: "start", frame: frame("b") });
    expect(waiting.shown?.id).toBe("a");
    const swapped = previewReducer(
      waiting,
      send("b", { type: "mounted", snapshot: snapshot("B") }),
    );
    expect(swapped).toMatchObject({
      shown: { id: "b" },
      pending: null,
      stale: false,
      first: { text: "B" },
    });
  });

  it("変換や立ち上げで止まったら、前の枠を残して古いと示す", () => {
    const problem = explain("Unexpected token", "compile");
    const compile = play(...running, { type: "compile-failed", problem });
    expect(compile).toMatchObject({ shown: { id: "a" }, stale: true });
    const boot = play(
      ...running,
      { type: "start", frame: frame("b") },
      send("b", { type: "failed", error: { message: "x is not defined" } }),
    );
    expect(boot).toMatchObject({
      shown: { id: "a" },
      pending: null,
      stale: true,
    });
    expect(boot.problems[0].title).toContain("x");
  });

  it("空欄のあるコードに戻ったら、前の結果を残さない", () => {
    expect(play(...running, { type: "blank" })).toBe(INITIAL_PREVIEW);
  });

  it("URL欄のパスは、日本語を読める形にする", () => {
    expect(readablePath("/users/%E8%91%B5?tab=a%2Fb")).toBe(
      "/users/葵?tab=a%2Fb",
    );
    expect(readablePath("/%E3%81")).toBe("/%E3%81");
  });

  it("直ったら、間違いの表示を消す", () => {
    const state = play(
      ...running,
      { type: "compile-failed", problem: explain("x", "compile") },
      { type: "start", frame: frame("c") },
      send("c", { type: "mounted", snapshot: snapshot("C") }),
    );
    expect(state).toMatchObject({ stale: false, problems: [] });
  });

  it("同じ注意は1回だけ、止まった間違いは注意より先に並べる", () => {
    const warning: FrameMessage = {
      type: "warning",
      message: "Failed to resolve component: A",
    };
    const state = play(
      ...running,
      send("a", warning),
      send("a", warning),
      send("a", { type: "error", error: { message: "b is not a function" } }),
    );
    expect(state.problems.map(({ kind }) => kind)).toEqual([
      "runtime",
      "warning",
    ]);
  });

  it("知らない枠からの知らせは無視する", () => {
    const state = play(...running);
    expect(
      previewReducer(
        state,
        send("z", { type: "snapshot", snapshot: snapshot("Z") }),
      ),
    ).toBe(state);
  });
});
