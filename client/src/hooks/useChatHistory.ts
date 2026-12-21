import { useState, useCallback } from "react";
import { removeFromStorage } from "@/lib/storage-fallback";

const STORAGE_KEY = "chat-history";
const MAX_MESSAGES = 50;

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  /** 発言時に開いていたページ。履歴はページを跨いで残るため 1 件ごとに記録する。
   *  この項目より前に保存された履歴には無いので optional。 */
  pagePath?: string;
  pageTitle?: string | null;
}

function loadMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveMessages(messages: ChatMessage[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
}

// 容量切れなどで保存できなくても、画面上の履歴はそのまま使えるようにする
// （saveMessagesはプライバシーポリシーの出典として引用されているので、本体は変えない）
function persistMessages(messages: ChatMessage[]) {
  try {
    saveMessages(messages);
  } catch {
    // 保存できなかった履歴は、このタブを閉じると消える
  }
}

export function useChatHistory() {
  const [messages, setMessages] = useState<ChatMessage[]>(loadMessages);

  const addMessage = useCallback(
    (
      role: "user" | "assistant",
      content: string,
      page?: { path: string; title: string | null },
    ) => {
      const msg: ChatMessage = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        role,
        content,
        timestamp: Date.now(),
        ...(page ? { pagePath: page.path, pageTitle: page.title } : {}),
      };
      setMessages((prev) => {
        const next = [...prev, msg].slice(-MAX_MESSAGES);
        persistMessages(next);
        return next;
      });
      return msg;
    },
    [],
  );

  const updateLastMessage = useCallback((content: string) => {
    setMessages((prev) => {
      if (prev.length === 0) return prev;
      const updated = [...prev];
      updated[updated.length - 1] = {
        ...updated[updated.length - 1],
        content,
      };
      persistMessages(updated);
      return updated;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setMessages([]);
    removeFromStorage(STORAGE_KEY);
  }, []);

  return { messages, addMessage, updateLastMessage, clearHistory };
}
