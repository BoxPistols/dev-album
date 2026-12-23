/**
 * 検査を赤にするかを決める。
 *
 * 不一致（原文が変わった）は 1 件でも赤にする。検査が捉えたい変化そのもの。
 * 取得できなかったものは割合で分ける。相手側の都合で数件取れないことは毎回起きるので
 * （GitHub Actions のランナー IP は 403 で弾く出典があり、web.archive.org は時々応答しない）、
 * それで毎週赤くすると通知が読まれなくなって本当の変化を運べなくなる。
 * 逆に大半が取れていないなら、個別の出典ではなく検査そのものが動いていない。
 */
export const UNREACHABLE_LIMIT = 0.05;

export function decideOutcome({ mismatched, problems, unreachable, attempted }) {
  const ratio = attempted === 0 ? 1 : unreachable / attempted;
  const tooManyUnreachable = ratio > UNREACHABLE_LIMIT;
  return {
    ratio,
    tooManyUnreachable,
    failed: mismatched > 0 || problems > 0 || tooManyUnreachable,
  };
}
