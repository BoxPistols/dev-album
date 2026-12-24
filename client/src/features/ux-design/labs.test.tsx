import { useState, type ComponentType } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AssumptionLab from "./assumption/AssumptionLab";
import { VOICES } from "./assumption/story";
import BookingLab from "./booking/BookingLab";
import { ISSUES } from "./booking/issues";
import { DELAY } from "./booking/screen";
import CardSortLab from "./card-sort/CardSortLab";
import { CARDS, START } from "./card-sort/cards";
import ColorVisionLab from "./color-vision/ColorVisionLab";
import ContrastLab from "./contrast/ContrastLab";
import DiamondLab from "./diamond/DiamondLab";
import DiscoveryLab from "./discovery/DiscoveryLab";
import GroupingLab from "./grouping/GroupingLab";
import HmwLab from "./hmw/HmwLab";
import InterviewLab from "./interview/InterviewLab";
import { QUESTIONS } from "./interview/script";
import JourneyLab from "./journey/JourneyLab";
import NotesLab from "./notes/NotesLab";
import { CLAIMS, KIND_LABEL, MEMOS } from "./notes/memos";
import PromptLab from "./prompt/PromptLab";
import RippleLab from "./ripple/RippleLab";
import ThreeSwitchesLab from "./three-switches/ThreeSwitchesLab";
import TokenLab from "./tokens/TokenLab";
import TransitionLab from "./transition/TransitionLab";
import TreeTestLab from "./tree-test/TreeTestLab";
import TwoFormsLab from "./two-forms/TwoFormsLab";
import TypeScaleLab from "./type-scale/TypeScaleLab";
import VariantLab from "./variants/VariantLab";
import WireLab from "./wireframe/WireLab";

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const press = (name: string | RegExp) => fireEvent.click(button(name));
const check = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("checkbox", { name }));
const slide = (name: string | RegExp, value: number) =>
  fireEvent.change(screen.getByRole("slider", { name }), { target: { value } });
const type = (name: string | RegExp, value: string) =>
  fireEvent.change(screen.getByRole("textbox", { name }), {
    target: { value },
  });
/** 「達成した数 / 全部の数」 */
const progress = () => screen.getByText(/^\d+ \/ \d+$/, { selector: "span" });

/** 情報アーキテクチャのページと同じつなぎ方 */
function SortAndTest() {
  const [sorting, setSorting] = useState(START);
  return (
    <>
      <div data-testid="sort">
        <CardSortLab sorting={sorting} onChange={setSorting} />
      </div>
      <div data-testid="tree">
        <TreeTestLab sorting={sorting} />
      </div>
    </>
  );
}

function sortAllInto(box: string) {
  for (let i = 0; i < CARDS.length; i++) press(box);
}

/** 見本ごとの、全部のミッションを達成する操作 */
const LABS: { name: string; Lab: ComponentType; play: () => void }[] = [
  {
    name: "3つのスイッチ",
    Lab: ThreeSwitchesLab,
    play: () => {
      for (const box of screen.getAllByRole("checkbox")) fireEvent.click(box);
    },
  },
  {
    name: "2つの画面の予約",
    Lab: TwoFormsLab,
    play: () => {
      press("予約する");
      type("ふりがな", "やまだ はなこ");
      type("電話番号", "09000000000");
      press("予約する");
      press("画面B");
      press("予約する");
      expect(screen.getByRole("textbox", { name: "郵便番号" })).toHaveFocus();
      type("郵便番号", "123-4567");
      type("人数", "2");
      press("予約する");
    },
  },
  {
    name: "2つのひし形",
    Lab: DiamondLab,
    play: () => {
      slide(/出す案の数/, 6);
      slide(/話を聞く人数/, 5);
      slide(/出す案の数/, 1);
    },
  },
  {
    name: "声を読む前と後",
    Lab: AssumptionLab,
    play: () => {
      press("お知らせを毎日送る");
      for (const { who } of VOICES) press(new RegExp(who));
      const pickIn = (group: RegExp, name: string) =>
        fireEvent.click(
          within(screen.getByRole("group", { name: group })).getByRole(
            "button",
            { name },
          ),
        );
      // 声を読んだあとは、最初の答えを変えられない
      pickIn(/^1\./, "駅の棚でも受け取れるようにする");
      expect(
        within(screen.getByRole("group", { name: /^1\./ })).getByRole(
          "button",
          { name: "お知らせを毎日送る" },
        ),
      ).toHaveAttribute("aria-pressed", "true");
      pickIn(/^3\./, "駅の棚でも受け取れるようにする");
      expect(screen.getByText(/6人多く受け取れました/)).toBeInTheDocument();
    },
  },
  {
    name: "問いの幅",
    Lab: HmwLab,
    play: () => {
      slide("問いの幅", 2);
      slide("問いの幅", 1);
      type(/自分の案を足す/, "見本の設定を選べる");
      press("足す");
      expect(screen.getByText("見本の設定を選べる")).toBeInTheDocument();
    },
  },
  {
    name: "事実と解釈",
    Lab: NotesLab,
    play: () => {
      MEMOS.forEach(({ kind }, i) => {
        press(KIND_LABEL[kind]);
        press(i + 1 < MEMOS.length ? "次のメモ" : "結果を見る");
      });
      for (const id of CLAIMS[0].basis) {
        check(MEMOS.find((memo) => memo.id === id)?.text ?? "");
      }
    },
  },
  {
    name: "4つの質問",
    Lab: InterviewLab,
    play: () => {
      for (const id of ["easy", "last", "forget", "quit"]) {
        press(QUESTIONS.find((q) => q.id === id)?.text ?? "");
      }
      // 4つ聞いたあとは、増えない
      press(QUESTIONS.find((q) => q.id === "arrive")?.text ?? "");
      expect(screen.getByText("分かった出来事（3）")).toBeInTheDocument();
    },
  },
  {
    name: "感情の曲線",
    Lab: JourneyLab,
    play: () => {
      press(/^検討/);
      slide("検討の気持ち", -1);
      press(/^購入/);
      slide("購入の気持ち", -2);
      press(/^利用/);
      slide("利用の気持ち", 1);
      press("箱に、お礼の手紙を入れる");
      press("送料を、商品の画面で見せる");
    },
  },
  {
    name: "部品を並べる",
    Lab: WireLab,
    play: () => {
      for (let i = 0; i < 6; i++) press("「予約する」ボタンを上へ");
      for (let i = 0; i < 3; i++) press("空いている日を上へ");
      slide("見る人の画面の高さ", 560);
    },
  },
  {
    name: "余白とまとまり",
    Lab: GroupingLab,
    play: () => {
      slide("項目の間の余白", 32);
      slide(/項目の中の余白/, 4);
      slide("行間", 2);
      slide("項目の間の余白", 0);
      slide(/項目の中の余白/, 20);
    },
  },
  {
    name: "コントラスト",
    Lab: ContrastLab,
    play: () => {
      press("文字色と背景色を入れ替える");
      press("オレンジのボタン");
      const [, background] = screen.getAllByRole("slider", { name: "明るさ" });
      fireEvent.change(background, { target: { value: 38 } });
    },
  },
  {
    name: "色の見え方",
    Lab: ColorVisionLab,
    play: () => {
      press("2型（D型）");
      check("記号と文字を足す");
      press("明るさに差を付ける");
    },
  },
  {
    name: "文字の階層",
    Lab: TypeScaleLab,
    play: () => {
      press("1.333倍");
      check(/ぼかして見る/);
      slide("本文の大きさ", 18);
    },
  },
  {
    name: "ブランドの色の変更",
    Lab: RippleLab,
    play: () => {
      press(/一括で置き換える/);
      for (const name of ["タブの印", "残り席の札", "グラフの「水曜」"]) {
        press(new RegExp(`${name}を直す`));
      }
      press("トークンで参照");
      press("color/actionの値を変える");
      expect(
        screen.getByText(/直書きは4回、トークンは1回です/),
      ).toBeInTheDocument();
    },
  },
  {
    name: "遷移の動き",
    Lab: TransitionLab,
    play: () => {
      press("プッシュ");
      press("進む");
      press("戻る");
      press("スマートアニメート");
      slide("時間", 1000);
      press("進む");
      press("戻る");
      check("動きを減らす");
      press("進む");
    },
  },
  {
    name: "トークンの参照",
    Lab: TokenLab,
    play: () => {
      slide("明るさ", 30);
      press("ダーク");
      press(/^color\/action/);
      press(/^tab\/indicator/);
      press("color/text");
      const details = screen.getByText(/DTCG形式で書き出す/).closest("details");
      if (!details) throw new Error("書き出しの欄が無い");
      details.open = true;
      fireEvent(details, new Event("toggle"));
    },
  },
  {
    name: "ボタンの軸",
    Lab: VariantLab,
    play: () => {
      press("Secondary");
      press("Large");
      press("Disabled");
      check(/Danger/);
      check(/アイコンの軸/);
      expect(screen.getByText("72通り")).toBeInTheDocument();
    },
  },
  {
    name: "指示の言葉",
    Lab: PromptLab,
    play: () => {
      press("color/actionを使って");
      press("Button（Primary、Medium）");
      press("新しい色や部品は作らないで");
      press("緑");
    },
  },
  {
    name: "予約の画面",
    Lab: BookingLab,
    play: () => {
      type("希望日", "1/9");
      press("送信");
      expect(screen.getByText("入力エラー")).toBeInTheDocument();
      type("希望日", "2027/01/09");
      press("送信");
      press("送信");
      act(() => vi.advanceTimersByTime(DELAY));
      expect(screen.getByText(/予約が2件になりました/)).toBeInTheDocument();
      for (const { text } of ISSUES) check(text);
      for (const group of ["影響", "頻度"]) {
        for (const el of screen.getAllByRole("group", { name: group })) {
          fireEvent.click(within(el).getByRole("button", { name: "高い" }));
        }
      }
      for (const { fix } of ISSUES) check(fix);
      type(/希望日/, "1/9");
      press("送信");
      act(() => vi.advanceTimersByTime(DELAY));
    },
  },
  {
    name: "人数と割合",
    Lab: DiscoveryLab,
    play: () => {
      slide(/参加する人数/, 5);
      slide(/出会う割合/, 10);
      slide(/参加する人数/, 16);
    },
  },
];

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("見本のミッション", () => {
  it.each(LABS)("$name: 最初は0、操作で全部達成できる", ({ Lab, play }) => {
    render(<Lab />);
    expect(progress().textContent).toMatch(/^0 \//);
    play();
    const [done, all] = (progress().textContent ?? "").split(" / ");
    expect(done).toBe(all);
  });

  it("カードを分けると、その箱で木を試せる", () => {
    render(<SortAndTest />);
    const sort = within(screen.getByTestId("sort"));
    const tree = within(screen.getByTestId("tree"));
    const progressOf = (lab: typeof sort) =>
      lab.getByText(/^\d+ \/ 3$/, { selector: "span.tabular-nums" })
        .textContent;
    expect(progressOf(sort)).toBe("0 / 3");
    expect(progressOf(tree)).toBe("0 / 3");

    // 全部のカードを1つ目の箱に入れ、名前を変える
    sortAllInto("来る前に");
    fireEvent.click(sort.getByRole("button", { name: "ほかの5人と比べる" }));
    fireEvent.change(sort.getByRole("textbox", { name: "箱1の名前" }), {
      target: { value: "全部" },
    });
    expect(progressOf(sort)).toBe("3 / 3");

    const goals = ["入園料", "ベビーカーの貸し出し", "今日のえさやり"];
    const solve = (boxes: string[]) =>
      boxes.forEach((box, i) => {
        fireEvent.click(tree.getByRole("button", { name: box }));
        fireEvent.click(tree.getByRole("button", { name: goals[i] }));
      });
    solve(["総務", "施設", "広報"]);
    fireEvent.click(tree.getByRole("button", { name: "来る人の言葉" }));
    solve(["来る前に", "園に着いたら", "園に着いたら"]);
    fireEvent.click(tree.getByRole("button", { name: "自分が分けた箱" }));
    solve(["全部", "全部", "全部"]);
    expect(progressOf(tree)).toBe("3 / 3");
  });
});

describe("押したあとの焦点", () => {
  /** キーボードと同じように、焦点を当ててから押す */
  const pressWithFocus = (el: HTMLElement) => {
    el.focus();
    fireEvent.click(el);
  };

  it("最後のメモを分けると、結果の文へ移る", () => {
    render(<NotesLab />);
    MEMOS.forEach(({ kind }, i) => {
      press(KIND_LABEL[kind]);
      pressWithFocus(button(i + 1 < MEMOS.length ? "次のメモ" : "結果を見る"));
    });
    expect(screen.getByText(/8枚のうち8枚/)).toHaveFocus();
    pressWithFocus(button("もう一度分ける"));
    expect(screen.getByText(MEMOS[0].text)).toHaveFocus();
  });

  it("木で正しい項目を選ぶと、次の課題の最初の箱へ移る", () => {
    render(<TreeTestLab sorting={START} />);
    press("総務");
    pressWithFocus(button("入園料"));
    expect(button("総務")).toHaveFocus();
  });

  it("1か所ずつ直しても、終わるまで送信を続けても、焦点が残る", () => {
    render(<RippleLab />);
    press(/一括で置き換える/);
    pressWithFocus(button("タブの印を直す"));
    expect(button("タブの印を直した")).toHaveFocus();
    cleanup();

    render(<TwoFormsLab />);
    type("ふりがな", "やまだ はなこ");
    type("電話番号", "09000000000");
    pressWithFocus(button("予約する"));
    expect(screen.getByText(/^予約できました/)).toBeInTheDocument();
    expect(button("予約する")).toHaveFocus();
  });

  it("予約の結果に変わると、結果の1行目へ移る。ほかを操作していれば動かさない", () => {
    render(<BookingLab />);
    const book = () => {
      type("希望日", "2027/01/09");
      pressWithFocus(button("送信"));
    };
    book();
    act(() => vi.advanceTimersByTime(DELAY));
    expect(screen.getByText("予約を受け付けました")).toHaveFocus();

    press("予約をやり直す");
    book();
    const box = screen.getByRole("checkbox", { name: ISSUES[0].text });
    box.focus();
    act(() => vi.advanceTimersByTime(DELAY));
    expect(box).toHaveFocus();
  });
});

describe("状態の扱い", () => {
  it("達成の印は、操作を戻しても消えない", () => {
    render(<VariantLab />);
    check(/Danger/);
    expect(progress()).toHaveTextContent("1 / 3");
    check(/Danger/);
    expect(progress()).toHaveTextContent("1 / 3");
  });

  it("消えた選択肢を選んだままにしない", () => {
    render(<VariantLab />);
    check(/Danger/);
    press("Danger");
    check(/Danger/);
    expect(button("Primary")).toHaveAttribute("aria-pressed", "true");
  });

  it("色として読めない文字のあいだは、直前の色のまま", () => {
    render(<ContrastLab />);
    const field = screen.getByRole("textbox", { name: "文字色の16進の値" });
    fireEvent.change(field, { target: { value: "#000000" } });
    expect(screen.getByText("21.00:1")).toBeInTheDocument();
    fireEvent.change(field, { target: { value: "#00000" } });
    expect(screen.getByText("21.00:1")).toBeInTheDocument();
    expect(field).toHaveAttribute("aria-invalid", "true");
  });

  it("日付の問題を直すと、日付の書き方の案内も変わる", () => {
    render(<BookingLab />);
    expect(screen.getByText(/だけです。$/)).toHaveTextContent("2027/01/09");
    type("希望日", "2027/01/09");
    press("送信");
    act(() => vi.advanceTimersByTime(DELAY));
    check(ISSUES.find(({ id }) => id === "format")?.fix ?? "");
    expect(screen.getByText(/のように書けます。$/)).toHaveTextContent("1/9");
    expect(screen.queryByText(/だけです。$/)).not.toBeInTheDocument();
  });

  it("行間を広げても比が変わらないうちは、比が下がった印を付けない", () => {
    render(<GroupingLab />);
    slide("行間", 2);
    expect(progress()).toHaveTextContent("0 / 3");
  });

  it("色を変えても画面の部品が変わらないテーマでは、印を付けない", () => {
    render(<TokenLab />);
    press("ダーク");
    slide("明るさ", 30);
    expect(progress()).toHaveTextContent("0 / 4");
  });

  it("打ち手のあとも同じ場面がいちばん低いときは、上がった点を伝える", () => {
    render(<JourneyLab />);
    press(/^検討/);
    slide("検討の気持ち", -2);
    press("ほかの商品との比較表を置く");
    expect(
      screen.getByText(/打ち手のあと、いちばん低いのは検討の-1です/),
    ).toBeInTheDocument();
  });

  it("1回の操作で2つ達成したら、2つとも読み上げる", () => {
    render(<TypeScaleLab />);
    check(/ぼかして見る/);
    press("1.333倍");
    expect(screen.getByText(/^達成: /).textContent).toMatch(
      /ぼかしても.+8文字以上/,
    );
  });

  it("くり返しは、同じボタンで止まる", () => {
    render(<TransitionLab />);
    press("くり返す");
    act(() => vi.advanceTimersByTime(300 + 900));
    expect(button("戻る")).toBeInTheDocument();
    press("止める");
    act(() => vi.advanceTimersByTime(10_000));
    expect(button("戻る")).toBeInTheDocument();
  });

  it("動きを減らしているあいだは、くり返さない", () => {
    render(<TransitionLab />);
    press("くり返す");
    check("動きを減らす");
    act(() => vi.advanceTimersByTime(10_000));
    expect(button("進む")).toBeInTheDocument();
    press("くり返す");
    expect(button("くり返す")).toHaveAttribute("aria-disabled", "true");
  });
});
