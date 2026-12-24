// ミッションの達成を判定するときに使う、やり取りの見方

import type { Method } from "./http";
import { exchangesOf } from "./session";
import type { BaseState, Entry, Exchange } from "./types";

interface Want {
  method?: Method;
  /** パスの先頭からの一致。正規表現も使える */
  path?: RegExp;
  status?: number;
}

const fits = <S extends BaseState>(
  { request, response }: Exchange<S>,
  { method, path, status }: Want,
) =>
  (method === undefined || request.method === method) &&
  (path === undefined || path.test(request.target)) &&
  (status === undefined || response.status === status);

/** 条件に合うやり取り（古い順） */
export const sent = <S extends BaseState>(
  entries: Entry<S>[],
  want: Want,
): Exchange<S>[] => exchangesOf(entries).filter((e) => fits(e, want));

export const hasSent = <S extends BaseState>(
  entries: Entry<S>[],
  want: Want,
): boolean => sent(entries, want).length > 0;

const sameRequest = <S extends BaseState>(a: Exchange<S>, b: Exchange<S>) =>
  a.request.method === b.request.method &&
  a.request.target === b.request.target &&
  a.request.body === b.request.body &&
  JSON.stringify(a.request.headers) === JSON.stringify(b.request.headers);

/** 同じリクエストを2回以上送ったときの、最初と次の組 */
export function repeated<S extends BaseState>(
  entries: Entry<S>[],
  want: Want,
): [Exchange<S>, Exchange<S>][] {
  const list = sent(entries, want);
  return list.flatMap((first, i) => {
    const next = list.slice(i + 1).find((later) => sameRequest(first, later));
    return next ? [[first, next] as [Exchange<S>, Exchange<S>]] : [];
  });
}
