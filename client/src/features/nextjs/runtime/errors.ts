import type { Problem, ProblemPhase } from "../core/types";
import { explainMessage, LabError, makeProblem } from "../core/problems";
import { whereOf } from "./modules";

/** エラーに付ける目印（digest）。サーバーで起きたことを、ブラウザが見分けるために使う */

export const digestOf = (error: unknown): string => {
  const digest =
    typeof error === "object" && error !== null && "digest" in error
      ? error.digest
      : undefined;
  return typeof digest === "string" ? digest : "";
};

const withDigest = (message: string, digest: string) =>
  Object.assign(new Error(message), { digest });

export type RedirectType = "push" | "replace";

export const redirectError = (url: string, type: RedirectType, status: number) =>
  withDigest("NEXT_REDIRECT", `NEXT_REDIRECT;${type};${url};${status};`);

export const httpError = (status: 401 | 403 | 404) =>
  withDigest(
    `NEXT_HTTP_ERROR_FALLBACK;${status}`,
    `NEXT_HTTP_ERROR_FALLBACK;${status}`,
  );

/** 前もって作る画面で、useSearchParamsを使った所に付ける目印。そこだけをブラウザで作る */
export const SEARCH_BAILOUT = "BAILOUT_TO_CLIENT_SIDE_RENDERING";

export const searchBailout = () =>
  withDigest("Bail out to client-side rendering: useSearchParams()", SEARCH_BAILOUT);

export function readRedirect(
  digest: string,
): { type: RedirectType; url: string; status: number } | null {
  if (!digest.startsWith("NEXT_REDIRECT;")) return null;
  const [, type, ...rest] = digest.split(";");
  const status = Number(rest.at(-2));
  return {
    type: type === "push" ? "push" : "replace",
    url: rest.slice(0, -2).join(";"),
    status,
  };
}

export function readHttpStatus(digest: string): number | null {
  const status = /^NEXT_HTTP_ERROR_FALLBACK;(\d+)$/.exec(digest)?.[1];
  return status ? Number(status) : null;
}

/** redirectやnotFoundのように、流れを変えるために投げた物か */
export const isControlFlow = (digest: string) => digest.startsWith("NEXT_");

/** useが、まだ届いていない値を待つために投げる物か */
export const isSuspending = (error: unknown): boolean =>
  !(error instanceof Error) ||
  /Suspense Exception|A React component suspended/.test(error.message);

/** 開発中は元の文をブラウザへ届け、本番では番号だけを届ける */
export function serverDigest(error: unknown, keepMessage: boolean): string {
  const digest = digestOf(error);
  if (digest) return digest;
  const message = error instanceof Error ? error.message : String(error);
  let hash = 5381;
  for (const char of message + (whereOf(error)?.file ?? ""))
    hash = ((hash * 33) ^ char.charCodeAt(0)) >>> 0;
  return keepMessage
    ? `NEXTLAB;${hash};${message.split("\n")[0]}`
    : String(hash);
}

/** ブラウザが受け取ったエラーを、error.tsxに渡す形へ戻す */
export function reviveError(error: unknown): Error & { digest?: string } {
  const source = error instanceof Error ? error : new Error(String(error));
  const [mark, digest, ...message] = digestOf(source).split(";");
  return mark === "NEXTLAB"
    ? withDigest(message.join(";"), digest)
    : source;
}

export function problemOf(
  error: unknown,
  phase: ProblemPhase,
  where?: { file?: string; line?: number } | null,
): Problem {
  const at = { ...(whereOf(error) ?? where ?? {}), phase };
  if (error instanceof LabError)
    return makeProblem(error.code, error.detail, at);
  const raw = error instanceof Error ? error.message : String(error);
  const { code, name } = explainMessage(raw, phase);
  return makeProblem(code, name, at);
}
