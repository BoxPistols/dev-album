export interface KeptItem {
  title: string;
  unread: boolean;
}

export interface Keeping {
  /** サイトのフィードに、いま並んでいる記事 */
  feed: string[];
  /** history.jsonに覚えている記事 */
  items: KeptItem[];
  /** サイトが閉じているか */
  closed: boolean;
  /** 最後に確かめた結果。まだ確かめていなければ空 */
  message: string;
}

const POSTS = [
  "冬のブレンドを始めました",
  "焼きりんごのタルト",
  "大みそかは15時まで",
  "豆の福袋",
];

export const START: Keeping = {
  feed: ["年末年始の営業時間"],
  items: [],
  closed: false,
  message: "",
};

/** まだ出していない記事があるか */
export const canPost = ({ feed }: Keeping) => feed.length <= POSTS.length;

export const post = (state: Keeping): Keeping =>
  canPost(state)
    ? { ...state, feed: [POSTS[state.feed.length - 1], ...state.feed] }
    : state;

export const toggleClosed = (state: Keeping): Keeping => ({
  ...state,
  closed: !state.closed,
});

/** GoのHistory.updateと同じ手順で、確かめた結果を足す */
export function update(state: Keeping): Keeping {
  if (state.closed) {
    return {
      ...state,
      message: "読めませんでした。覚えている記事は、そのまま残す",
    };
  }
  const seen = new Set(state.items.map((item) => item.title));
  const fresh = state.feed.filter((title) => !seen.has(title));
  if (state.items.length === 0) {
    return {
      ...state,
      items: fresh.map((title) => ({ title, unread: false })),
      message: "新しい記事0件。初めて読めたので、いまある記事を既読で覚えた",
    };
  }
  return {
    ...state,
    items: [...fresh.map((title) => ({ title, unread: true })), ...state.items],
    message: `新しい記事${fresh.length}件`,
  };
}
