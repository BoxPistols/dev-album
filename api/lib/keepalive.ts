import type { Redis } from "@upstash/redis";
import { createHash, timingSafeEqual } from "node:crypto";

// Upstashの無料プランは、使われない期間が続くとデータベースを止める（2026-12に実際に止まった）。
// チャットが使われない日でも1日1回は書き込みが届くよう、Vercel Cronから呼ぶ
export const KEEPALIVE_KEY = "keepalive:last";
const KEEPALIVE_TTL_SECONDS = 7 * 24 * 60 * 60;

/**
 * Vercel CronはCRON_SECRETが設定されていると「Authorization: Bearer <値>」を付けて呼ぶ。
 * 未設定なら拒む。誰でも呼べると、連打でUpstashのコマンド数を使い切られ、回数制限そのものが止まる
 */
export function isAuthorizedCron(
  authorization: string | undefined,
  secret: string | undefined,
): boolean {
  if (!secret || !authorization) return false;
  // 長さの違いで早く返すと秘密値の長さが漏れるので、固定長のハッシュにしてから比べる
  const digest = (v: string) => createHash("sha256").update(v).digest();
  return timingSafeEqual(digest(`Bearer ${secret}`), digest(authorization));
}

/** 読み取りだけでは活動と見なされない場合に備え、書き込みで触る */
export async function touchRedis(redis: Redis, now: Date): Promise<void> {
  await redis.set(KEEPALIVE_KEY, now.toISOString(), {
    ex: KEEPALIVE_TTL_SECONDS,
  });
}
