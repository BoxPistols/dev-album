/** 文字列から決まる32ビットの数（FNV-1a） */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * クイズの選択肢を、問題文から決まる順番に並べ替える。
 * 教材を書くとき、正解は2番目に置かれやすい（点検時は568問のうち65%が2番目だった）。
 * 並びを乱数で変えると、開き直すたびに位置が変わって解説と見比べにくいので、同じ問題はいつも同じ並びにする
 */
export function orderQuizOptions<T>(question: string, options: readonly T[]): T[] {
  const ordered = [...options];
  let state = hash(question);
  for (let i = ordered.length - 1; i > 0; i--) {
    // 32ビットの線形合同法。下位の桁は偏るので、上位16ビットを使う
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = (state >>> 16) % (i + 1);
    [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
  }
  return ordered;
}
