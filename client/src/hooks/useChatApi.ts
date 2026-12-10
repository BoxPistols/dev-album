// implementation-mirror: api/lib/quota.ts
import { useState, useCallback, useRef } from "react";
import { useLocation } from "wouter";
import { getEnrichedPageContext } from "@/lib/chatContext";
import { buildSystemPrompt } from "@/lib/chatPrompt";
import {
  MAX_CHAT_MESSAGE_CHARS,
  trimChatHistory,
} from "../../../api/lib/chatRequest";
import { searchFaq, formatFaqResponse } from "@/lib/faqSearch";
import { useChatHistory } from "./useChatHistory";
import { useChatSettings } from "./useChatSettings";
import { clientIdHeaders } from "@/lib/clientId";

export type ChatMode = "ai" | "faq";

export type ChatTier = "anonymous" | "byok" | null;

export interface QuotaInfo {
  /** 残り呼び出し回数 (null = ヘッダ未送信 = バックエンド未対応) */
  remaining: number | null;
  /** 現在の tier 上限 */
  limit: number | null;
  /** 次のリセット epoch 秒 (UTC) */
  resetEpoch: number | null;
  /** 現在の tier */
  tier: ChatTier;
}

const INITIAL_QUOTA: QuotaInfo = {
  remaining: null,
  limit: null,
  resetEpoch: null,
  tier: null,
};

function parseQuotaHeaders(headers: Headers): QuotaInfo {
  const parseNum = (v: string | null) => (v === null ? null : Number(v));
  const tierRaw = headers.get("X-Chat-Tier");
  const validTiers: ChatTier[] = ["anonymous", "byok"];
  const tier = validTiers.includes(tierRaw as ChatTier)
    ? (tierRaw as ChatTier)
    : null;
  return {
    remaining: parseNum(headers.get("X-RateLimit-Remaining")),
    limit: parseNum(headers.get("X-RateLimit-Limit")),
    resetEpoch: parseNum(headers.get("X-RateLimit-Reset")),
    tier,
  };
}

export function useChatApi() {
  const { messages, addMessage, updateLastMessage, clearHistory } =
    useChatHistory();
  const chatSettings = useChatSettings();
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<ChatMode>("ai");
  const [quota, setQuota] = useState<QuotaInfo>(INITIAL_QUOTA);
  const [location] = useLocation();
  const abortRef = useRef<AbortController | null>(null);
  // 送信のたびに進める。送信より遅れて届いた残量の読み取りで、新しい値を上書きしないため
  const sendSeqRef = useRef(0);
  // 送信中に始めた読み取りは、送信が枠を消費する前の値を返しうるので行わない
  const sendingRef = useRef(false);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isStreaming) return;

      setError(null);

      // 履歴に残すと次の送信も拒否されるので、上限を超える入力は送る前に止める
      if (text.length > MAX_CHAT_MESSAGE_CHARS) {
        setError(
          `メッセージが長すぎます。${MAX_CHAT_MESSAGE_CHARS}文字以内にしてください。`,
        );
        return;
      }

      const ctx = getEnrichedPageContext(location);
      // 履歴はページを跨いで残るので、どのページでの発言かを 1 件ごとに残す
      addMessage("user", text, { path: ctx.path, title: ctx.title });

      try {
        setIsStreaming(true);
        sendSeqRef.current += 1;
        sendingRef.current = true;

        const controller = new AbortController();
        abortRef.current = controller;

        // 会話履歴を組み立て（直近10件まで）
        const recentMessages = trimChatHistory(
          [...messages, { role: "user" as const, content: text }]
            .slice(-10)
            .map((m) => ({ role: m.role, content: m.content })),
        );

        const { selectedModel, userApiKey } = chatSettings;

        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...clientIdHeaders() },
          body: JSON.stringify({
            messages: recentMessages,
            systemPrompt: buildSystemPrompt(ctx),
            model: selectedModel.id,
            provider: selectedModel.provider,
            ...(userApiKey ? { userApiKey } : {}),
          }),
          signal: controller.signal,
        });

        // レスポンスヘッダから quota 情報を取得 (バックエンド未送信なら null 維持)
        setQuota(parseQuotaHeaders(response.headers));

        // 429: tier quota exhausted (匿名枠切れ)
        if (response.status === 429) {
          const reset = response.headers.get("X-RateLimit-Reset");
          const resetText = reset
            ? describeResetTime(Number(reset))
            : "UTC 0 時 (JST 9 時)";
          addMessage(
            "assistant",
            `今日の無料枠を使い切りました。${resetText}にリセットされます。それまでは FAQ 検索か、設定から API キーを入れて BYOK でご利用ください。`,
          );
          setIsStreaming(false);
          return;
        }

        // 503: API key 未設定 / global kill / サービス停止
        if (response.status === 503) {
          const globalKill =
            response.headers.get("X-Chat-Kill-Switch") === "true";
          if (globalKill) {
            addMessage(
              "assistant",
              "本日の全体枠が上限に達したため、匿名アクセスを停止しています。設定から API キーを入れて BYOK で引き続きご利用いただけます。",
            );
            setIsStreaming(false);
            return;
          }
          // owner key 未設定 → FAQ フォールバック
          setMode("faq");
          const faqResult = searchFaq(text, ctx.manualId);
          if (faqResult) {
            addMessage("assistant", formatFaqResponse(faqResult));
          } else {
            addMessage(
              "assistant",
              "この質問にはお答えできません。サイドバーから関連ページをお探しください。",
            );
          }
          setIsStreaming(false);
          return;
        }

        // 入力が上限を超えた。理由はサーバが返す
        if (response.status === 400) {
          const data = await response.json().catch(() => null);
          addMessage(
            "assistant",
            data?.error || "送信内容を受け付けられませんでした。",
          );
          setIsStreaming(false);
          return;
        }

        // ユーザーキー必須モデルでキー未設定
        if (response.status === 403) {
          const data = await response.json();
          addMessage(
            "assistant",
            data.error ||
              "このモデルには API キーが必要です。設定画面からキーを入力してください。",
          );
          setIsStreaming(false);
          return;
        }

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }

        setMode("ai");

        // ストリーミング受信
        const reader = response.body?.getReader();
        if (!reader) throw new Error("No response body");

        const decoder = new TextDecoder();
        let accumulated = "";
        addMessage("assistant", "");

        let buffer = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || !trimmed.startsWith("data: ")) continue;
            const data = trimmed.slice(6);
            if (data === "[DONE]") continue;

            try {
              const parsed = JSON.parse(data);
              if (parsed.error) {
                throw new Error(parsed.error);
              }
              if (parsed.text) {
                accumulated += parsed.text;
                updateLastMessage(accumulated);
              }
            } catch {
              // JSON パースエラーは無視
            }
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }

        // API 接続失敗 → FAQ フォールバック
        setMode("faq");
        const faqResult = searchFaq(text, ctx.manualId);
        if (faqResult) {
          addMessage("assistant", formatFaqResponse(faqResult));
        } else {
          const message =
            err instanceof Error ? err.message : "エラーが発生しました";
          setError(message);
          addMessage(
            "assistant",
            "接続エラーが発生しました。しばらく経ってからもう一度お試しください。",
          );
        }
      } finally {
        setIsStreaming(false);
        sendingRef.current = false;
        abortRef.current = null;
      }
    },
    [
      isStreaming,
      messages,
      location,
      addMessage,
      updateLastMessage,
      chatSettings,
    ],
  );

  // チャットを開いた時点で残り回数を出す。枠は消費しない（GET /api/chat）
  const { userApiKey } = chatSettings;
  const refreshQuota = useCallback(async () => {
    // BYOKは回数制限の対象外なので読まない
    if (userApiKey || sendingRef.current) return;
    const seq = sendSeqRef.current;
    try {
      const response = await fetch("/api/chat", {
        method: "GET",
        headers: clientIdHeaders(),
      });
      if (!response.ok || seq !== sendSeqRef.current) return;
      setQuota(parseQuotaHeaders(response.headers));
    } catch {
      // 読めなくても送信時に更新されるので、表示を出さないままにする
    }
  }, [userApiKey]);

  const cancelStream = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return {
    messages,
    sendMessage,
    cancelStream,
    clearHistory,
    isStreaming,
    error,
    mode,
    chatSettings,
    quota,
    refreshQuota,
  };
}

/**
 * リセット epoch 秒を「UTC X 時 (JST Y 時)」の学習者向け文言に変換。
 * 「明日の」など相対表現は日跨ぎの認知負荷を生むので避ける。
 */
function describeResetTime(resetEpoch: number): string {
  if (!Number.isFinite(resetEpoch) || resetEpoch <= 0) {
    return "UTC 0 時 (JST 9 時)";
  }
  const d = new Date(resetEpoch * 1000);
  const utcH = d.getUTCHours();
  const jstH = (utcH + 9) % 24;
  return `UTC ${utcH} 時 (JST ${jstH} 時)`;
}
