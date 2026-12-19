import { useState, useCallback } from "react";
import { removeFromStorage, writeStorage } from "@/lib/storage-fallback";

const STORAGE_KEY = "chat-settings";

export type ChatProvider = "openai" | "gemini";

export interface ChatModelOption {
  id: string;
  label: string;
  provider: ChatProvider;
  requiresUserKey: boolean;
}

export const MODEL_OPTIONS: ChatModelOption[] = [
  {
    id: "gpt-6-luna",
    label: "GPT-6 Luna",
    provider: "openai",
    requiresUserKey: false,
  },
  {
    id: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash-Lite",
    provider: "gemini",
    requiresUserKey: false,
  },
  // gemini-2.5-proは新規利用者に404を返すため外した。保存値に残っていてもselectedModelの照合でMODEL_OPTIONS[0]に戻る
];

interface ChatSettings {
  modelId: string;
  userApiKey: string;
}

const DEFAULT_SETTINGS: ChatSettings = {
  modelId: "gpt-6-luna",
  userApiKey: "",
};

function loadSettings(): ChatSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveSettings(settings: ChatSettings) {
  if (writeStorage(STORAGE_KEY, JSON.stringify(settings))) return;
  // キーを消そうとして書けなかったら項目ごと消す（古いキーを残さない。削除は容量を使わない）
  if (!settings.userApiKey) removeFromStorage(STORAGE_KEY);
}

export function useChatSettings() {
  const [settings, setSettings] = useState<ChatSettings>(loadSettings);

  const selectedModel =
    MODEL_OPTIONS.find((m) => m.id === settings.modelId) || MODEL_OPTIONS[0];

  // ユーザーキーが必要なモデルでキー未設定なら利用不可
  const isModelAvailable =
    !selectedModel.requiresUserKey || settings.userApiKey.length > 0;

  const setModelId = useCallback((modelId: string) => {
    setSettings((prev) => {
      const next = { ...prev, modelId };
      saveSettings(next);
      return next;
    });
  }, []);

  const setUserApiKey = useCallback((userApiKey: string) => {
    setSettings((prev) => {
      const next = { ...prev, userApiKey };
      saveSettings(next);
      return next;
    });
  }, []);

  return {
    modelId: settings.modelId,
    userApiKey: settings.userApiKey,
    selectedModel,
    isModelAvailable,
    setModelId,
    setUserApiKey,
  };
}
