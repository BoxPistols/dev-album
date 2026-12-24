import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/contexts/ThemeContext";
import type { VueExercise } from "./core/types";
import VueChallenge from "./VueChallenge";

// 書いた部品が動くかは、samples.test.tsとe2e/vue.spec.tsが見る。ここでは、書き換える行の示し方を見る
const EXERCISE: VueExercise = {
  id: "marks",
  title: "2つのファイル",
  description: "空欄を埋めます",
  files: [
    {
      name: "App.vue",
      code: "<script setup>\nconst count = ___(0)\n</script>",
    },
    { name: "Item.vue", code: '<template>\n  <p ___="ok">a</p>\n</template>' },
  ],
  answer: {
    "App.vue": "<script setup>\nconst count = ref(0)\n</script>",
    "Item.vue": '<template>\n  <p v-if="ok">a</p>\n</template>',
  },
  hints: [],
  checks: [],
};

const editor = (file: string) =>
  screen.getByRole<HTMLTextAreaElement>("textbox", { name: `${file}のコード` });
const selected = ({
  value,
  selectionStart,
  selectionEnd,
}: HTMLTextAreaElement) => value.slice(selectionStart, selectionEnd);
const marked = () =>
  Array.from(
    document.querySelectorAll<HTMLElement>("[data-mark]"),
    ({ dataset }) => `${dataset.line}:${dataset.mark}`,
  );

describe("VueChallenge: 書き換える行", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }));
    class Observer {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal("IntersectionObserver", Observer);
    vi.stubGlobal("ResizeObserver", Observer);
    Element.prototype.scrollIntoView = vi.fn();
    render(
      <ThemeProvider>
        <VueChallenge exercise={EXERCISE} />
      </ThemeProvider>,
    );
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("空欄の行に印が付き、ほかのファイルの残りの行へも動ける", () => {
    expect(marked()).toEqual(["2:todo"]);
    expect(document.querySelector("mark")?.textContent).toBe("___");
    fireEvent.click(screen.getByRole("button", { name: /^App\.vueの2行目/ }));
    expect(selected(editor("App.vue"))).toBe("___");

    fireEvent.click(screen.getByRole("button", { name: /^Item\.vueの2行目/ }));
    expect(
      screen
        .getByRole("tab", { name: /Item\.vue/ })
        .getAttribute("aria-selected"),
    ).toBe("true");
    expect(document.activeElement).toBe(editor("Item.vue"));
    expect(selected(editor("Item.vue"))).toBe("___");
  });

  it("空欄のある行を写して増やしたら、増えた空欄も示す。元の行を説明にして残しても、空欄には数えない", () => {
    const type = (value: string) =>
      fireEvent.change(editor("App.vue"), { target: { value } });
    type(
      "<script setup>\n// const count = ___(0)\nconst count = ref(0)\nconst total = ___(1)\n</script>",
    );
    expect(marked()).toEqual(["3:edited", "4:todo"]);
    expect(
      screen.getByRole("button", { name: /^App\.vueの4行目/ }),
    ).toBeTruthy();
  });

  it("埋めた行は残りの一覧から消え、印が「書き換えた」に変わる", () => {
    fireEvent.change(editor("App.vue"), {
      target: { value: EXERCISE.answer["App.vue"] },
    });
    expect(marked()).toEqual(["2:edited"]);
    expect(
      screen.queryByRole("button", { name: /^App\.vueの2行目/ }),
    ).toBeNull();
    expect(screen.getByRole("tab", { name: "App.vue" })).toBeTruthy();
    expect(
      screen.getByRole("tab", { name: "Item.vue（空欄あり）" }),
    ).toBeTruthy();
  });
});
