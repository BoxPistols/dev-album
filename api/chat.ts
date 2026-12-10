import type { VercelRequest, VercelResponse } from "@vercel/node";
import OpenAI from "openai";
import {
  consumeQuota,
  estimateTokens,
  extractClientIp,
  getRedis,
  nextUtcMidnightEpoch,
  peekQuota,
  QUOTA_POLICY_URL,
  secondsUntilReset,
  TIER_CAPS,
  todayUtc,
  type Tier,
} from "./lib/quota.js";
import { CLIENT_ID_HEADER, readClientId } from "./lib/clientId.js";
import {
  DEFAULT_MODELS,
  GEMINI_BASE_URL,
  isAllowedForServerKey,
  maxTokensFor,
  reasoningEffortFor,
} from "./lib/chatModels.js";
import { validateChatRequest } from "./lib/chatRequest.js";

interface ChatRequestBody {
  messages: { role: "user" | "assistant"; content: string }[];
  systemPrompt: string;
  model?: string;
  provider?: "openai" | "gemini";
  userApiKey?: string;
}

function getClient(
  provider: string,
  userApiKey?: string,
): { client: OpenAI; defaultModel: string } | null {
  if (provider === "gemini") {
    const apiKey = userApiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) return null;
    return {
      client: new OpenAI({ apiKey, baseURL: GEMINI_BASE_URL }),
      defaultModel: DEFAULT_MODELS.gemini,
    };
  }
  const apiKey = userApiKey || process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  return {
    client: new OpenAI({ apiKey }),
    defaultModel: DEFAULT_MODELS.openai,
  };
}

/** 200 / 429 / 503 すべてに付与する共通ヘッダ */
function setCommonHeaders(
  res: VercelResponse,
  tier: Tier,
  remaining: number | null,
  limit: number | null,
  quotaEnabled: boolean,
) {
  res.setHeader("X-Chat-Tier", tier);
  // 回数制限が実際に効いているか（Redisの接続情報があるか）を外から確かめられるようにする
  res.setHeader("X-Chat-Quota-Status", quotaEnabled ? "enabled" : "disabled");
  res.setHeader("X-Chat-Quota-Policy", QUOTA_POLICY_URL);
  res.setHeader("X-RateLimit-Reset", String(nextUtcMidnightEpoch()));
  if (limit !== null && Number.isFinite(limit)) {
    res.setHeader("X-RateLimit-Limit", String(limit));
  }
  if (remaining !== null && Number.isFinite(remaining)) {
    res.setHeader("X-RateLimit-Remaining", String(remaining));
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // GET: 枠を消費せずに残り回数だけを返す。チャットを開いた時点で残量を表示するため
  if (req.method === "GET") {
    res.setHeader("Cache-Control", "no-store");
    const redis = getRedis();
    if (!redis) {
      setCommonHeaders(res, "anonymous", null, TIER_CAPS.anonymous, false);
      return res.status(200).json({ ok: true });
    }
    const ip = extractClientIp(req.headers["x-forwarded-for"]);
    const ua = String(req.headers["user-agent"] ?? "unknown");
    const client = readClientId(req.headers[CLIENT_ID_HEADER]) ?? `ua:${ua}`;
    const peek = await peekQuota(redis, ip, client, todayUtc());
    setCommonHeaders(
      res,
      "anonymous",
      peek.enforced ? peek.remaining : null,
      peek.limit,
      peek.enforced,
    );
    return res.status(200).json({ ok: true });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { messages, systemPrompt, model, provider, userApiKey } =
    req.body as ChatRequestBody;

  // 枠を消費する前に大きさと形を検証する（1リクエストで匿名の枠を使い切らせないため）
  const invalid = validateChatRequest(messages, systemPrompt);
  if (invalid) {
    return res.status(400).json({ error: invalid });
  }

  const resolvedProvider = provider || "openai";

  // 許可リスト外のモデルはサーバのキーで実行させない (BYOK なら本人負担なので許可)
  if (model && !userApiKey && !isAllowedForServerKey(resolvedProvider, model)) {
    return res
      .status(403)
      .json({ error: "このモデルの利用には API キーの設定が必要です" });
  }

  // ── Tier 判定 + quota consume ──
  const redis = getRedis();
  const ip = extractClientIp(req.headers["x-forwarded-for"]);
  const ua = String(req.headers["user-agent"] ?? "unknown");
  // 最低保証はブラウザのIDで数える。送られないときはUser-Agentで代える
  const client = readClientId(req.headers[CLIENT_ID_HEADER]) ?? `ua:${ua}`;

  const tier: Tier = userApiKey ? "byok" : "anonymous";
  const day = todayUtc();
  const estimatedInput = messages.reduce(
    (sum, m) => sum + estimateTokens(m.content),
    systemPrompt ? estimateTokens(systemPrompt) : 0,
  );

  let remaining: number | null = null;
  let limit: number | null = null;
  let globalKill = false;
  let allowed = true;
  let enforced = false;

  if (redis) {
    const result = await consumeQuota(
      redis,
      tier,
      ip,
      client,
      day,
      estimatedInput,
    );
    // 数えられなかったとき（Redisの障害）は残り回数を返さない。上限値を返すと、減らない残量が表示される
    remaining =
      result.enforced && Number.isFinite(result.remaining)
        ? result.remaining
        : null;
    limit = Number.isFinite(result.limit) ? result.limit : null;
    globalKill = result.globalKill;
    allowed = result.allowed;
    enforced = result.enforced;
  } else if (tier !== "byok") {
    // Redis 未設定: カウンタなしで運用、残量は tier cap をそのまま表示 (情報提供のみ)
    limit = Number.isFinite(TIER_CAPS[tier]) ? TIER_CAPS[tier] : null;
  }

  // ── ヘッダ設定 (エラー応答にも必須) ──
  setCommonHeaders(res, tier, remaining, limit, enforced);

  // Global kill switch
  if (globalKill && tier !== "byok") {
    res.setHeader("X-Chat-Kill-Switch", "true");
    return res.status(503).json({
      error: "global_kill",
      message: "本日の全体枠が上限に達したため、匿名アクセスを停止しています。",
    });
  }

  // Tier quota exhausted
  if (!allowed) {
    res.setHeader("Retry-After", String(secondsUntilReset()));
    return res.status(429).json({
      error: "quota_exhausted",
      tier,
      message: "今日の無料枠を使い切りました。",
    });
  }

  const config = getClient(resolvedProvider, userApiKey);
  if (!config) {
    return res.status(503).json({ error: "API key not configured" });
  }

  const resolvedModel = model || config.defaultModel;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const maxTokens = maxTokensFor(resolvedModel);

    const stream = await config.client.chat.completions.create({
      model: resolvedModel,
      max_completion_tokens: maxTokens,
      ...(reasoningEffortFor(resolvedModel) && {
        reasoning_effort: reasoningEffortFor(resolvedModel),
      }),
      stream: true,
      messages: [
        { role: "system", content: systemPrompt || "" },
        ...messages.map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
      ],
    });

    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content;
      if (text) {
        res.write(`data: ${JSON.stringify({ text })}\n\n`);
      }
    }

    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";

    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
      res.end();
    } else {
      res.status(500).json({ error: message });
    }
  }
}
