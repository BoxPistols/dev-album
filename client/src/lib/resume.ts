import { getManualPages, getPageByPath, type PageInfo } from "./navigation";

/** 各マニュアルの1ページ目（一覧のページ）かどうか */
export function isManualHome(page: PageInfo): boolean {
  return page.path === `/${page.manualId}`;
}

/**
 * トップの「続きから」が指すページ。前の記録が無ければnull。
 * 最後に開いたページが未完了ならそのページ、完了していれば同じマニュアルの未完了のページを、先・手前の順に探す。
 */
export function findResumePage(lastPath: string, completed: readonly string[]): PageInfo | null {
  const last = getPageByPath(lastPath) ?? completed.map(getPageByPath).findLast((page) => page !== undefined);
  if (!last) return null;

  const done = new Set(completed);
  const pages = getManualPages(last.manualId);
  const index = pages.findIndex((page) => page.path === last.path);
  const inOrder = [...pages.slice(index), ...pages.slice(0, index)];
  return inOrder.find((page) => !done.has(page.path) && !isManualHome(page)) ?? pages[0];
}
