import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getRedis } from "./lib/quota.js";
import { isAuthorizedCron, touchRedis } from "./lib/keepalive.js";

// vercel.jsonのcronsから1日1回呼ばれる。回数制限のRedisが休止しないようにする
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    // 設定漏れに気づけるようログに残す。このままではRedisが休止する
    console.error("[keepalive] CRON_SECRETが未設定のため実行しません。Vercelの環境変数に設定してください。");
    return res.status(503).json({ ok: false, error: "cron_secret_not_configured" });
  }
  if (!isAuthorizedCron(req.headers.authorization, secret)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const redis = getRedis();
  if (!redis) {
    return res.status(503).json({ ok: false, error: "redis_not_configured" });
  }

  try {
    await touchRedis(redis, new Date());
    return res.status(200).json({ ok: true });
  } catch (error) {
    // 失敗をログに残す。続くようならデータベースが止まっている
    const message = error instanceof Error ? error.message : String(error);
    console.error("[keepalive] Redisに書き込めませんでした:", message);
    return res.status(502).json({ ok: false, error: "redis_unreachable" });
  }
}
