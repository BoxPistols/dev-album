import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createBackend,
  LabTimeoutError,
  type LabBackend,
} from "@/features/security/engine/backend";
import type { TestOutcome } from "@/features/security/engine/driver";
import type {
  Actor,
  BrowserRequestInit,
  HttpResponse,
  LabState,
  Scenario,
} from "@/features/security/engine/types";

export interface ActorPage {
  url: string;
  response: HttpResponse | null;
}

interface SavedProgress {
  code: string;
  achieved: string[];
  defended: boolean;
}

const STORAGE_PREFIX = "security-lab:";

function load(id: string, fallback: string): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + id);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedProgress>;
      return {
        code: typeof parsed.code === "string" ? parsed.code : fallback,
        achieved: Array.isArray(parsed.achieved)
          ? parsed.achieved.map(String)
          : [],
        defended: parsed.defended === true,
      };
    }
  } catch {
    // 読めない記録は無視して最初から始める
  }
  return { code: fallback, achieved: [], defended: false };
}

/**
 * 演習1本ぶんの状態と操作。模擬の世界はWorkerの中にあり、ここからは窓口（LabBackend）越しに触る。
 * 書き換えたコード・達成したミッションはlocalStorageに残す
 */
export function useSecurityLab(scenario: Scenario) {
  const backendRef = useRef<LabBackend | null>(null);
  const saved = useMemo(
    () => load(scenario.id, scenario.vulnerableCode),
    [scenario],
  );
  const [draft, setDraft] = useState(saved.code);
  /** いまサーバーで動いているコード */
  const [running, setRunning] = useState(saved.code);
  const [achieved, setAchieved] = useState<string[]>(saved.achieved);
  const [defended, setDefended] = useState(saved.defended);
  const [state, setState] = useState<LabState | null>(null);
  const [pages, setPages] = useState<Record<Actor, ActorPage>>({
    attacker: { url: scenario.startUrl.attacker ?? "", response: null },
    victim: { url: scenario.startUrl.victim ?? "", response: null },
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [compileError, setCompileError] = useState<string | null>(null);
  const [tests, setTests] = useState<TestOutcome[] | null>(null);

  const backend = () => {
    backendRef.current ??= createBackend();
    return backendRef.current;
  };

  useEffect(
    () => () => {
      backendRef.current?.dispose();
      backendRef.current = null;
    },
    [],
  );

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_PREFIX + scenario.id,
        JSON.stringify({
          code: draft,
          achieved,
          defended,
        } satisfies SavedProgress),
      );
    } catch {
      // 保存できない環境（プライベートブラウズなど）では記録を残さない
    }
  }, [scenario.id, draft, achieved, defended]);

  const refresh = useCallback(async () => {
    const snapshot = await backend().snapshot();
    setState(snapshot.state);
    setAchieved((previous) =>
      Array.from(new Set([...previous, ...snapshot.achieved])),
    );
    return snapshot.state;
  }, []);

  const openStart = useCallback(async () => {
    const next: Record<Actor, ActorPage> = {
      attacker: { url: scenario.startUrl.attacker ?? "", response: null },
      victim: { url: scenario.startUrl.victim ?? "", response: null },
    };
    for (const actor of scenario.actors) {
      const url = scenario.startUrl[actor];
      if (!url) continue;
      const result = await backend().request(actor, { url });
      next[actor] = { url: result.url, response: result.response };
    }
    setPages(next);
    await refresh();
  }, [scenario, refresh]);

  // 時間切れでWorkerが止まると世界も消えるので、最後に動かしたコードで作り直す
  const runningRef = useRef(running);
  runningRef.current = running;

  const guard = useCallback(
    async <T>(run: () => Promise<T>): Promise<T | undefined> => {
      setBusy(true);
      setError(null);
      try {
        return await run();
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        if (e instanceof LabTimeoutError) {
          try {
            await backend().init(scenario.id, runningRef.current);
            await openStart();
          } catch {
            // 作り直しにも失敗したら、利用者が「最初に戻す」で作り直せる
          }
        }
        return undefined;
      } finally {
        setBusy(false);
      }
    },
    [scenario.id, openStart],
  );

  /** 世界を作り直す。codeを渡すとそのコードでサーバーを動かす */
  const restart = useCallback(
    (code: string) =>
      guard(async () => {
        const result = await backend().init(scenario.id, code);
        setRunning(code);
        setCompileError(result.compileError ?? null);
        await openStart();
      }),
    [guard, scenario.id, openStart],
  );

  useEffect(() => {
    void restart(saved.code);
    // 演習が変わったときだけ作り直す
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenario.id]);

  const navigate = useCallback(
    (actor: Actor, init: BrowserRequestInit) =>
      guard(async () => {
        const result = await backend().request(actor, {
          initiator:
            init.initiator === undefined
              ? pages[actor].url || null
              : init.initiator,
          ...init,
        });
        setPages((previous) => ({
          ...previous,
          [actor]: { url: result.url, response: result.response },
        }));
        await refresh();
        return result;
      }),
    [guard, pages, refresh],
  );

  const victim = useCallback(
    (actionId: string, input: string) =>
      guard(async () => {
        await backend().victim(actionId, input);
        const latest = await refresh();
        const last = [...latest.network]
          .reverse()
          .find(
            (entry) => entry.actor === "victim" && entry.kind === "navigate",
          );
        if (last) {
          setPages((previous) => ({
            ...previous,
            victim: { url: latest.actors.victim.url, response: last.response },
          }));
        }
      }),
    [guard, refresh],
  );

  const runTests = useCallback(
    () =>
      guard(async () => {
        const outcomes = await backend().runTests(scenario.id, draft);
        setTests(outcomes);
        if (outcomes.every((o) => o.pass)) setDefended(true);
        return outcomes;
      }),
    [guard, scenario.id, draft],
  );

  const resetAll = useCallback(() => {
    setDraft(scenario.vulnerableCode);
    setTests(null);
    setAchieved([]);
    setDefended(false);
    void restart(scenario.vulnerableCode);
  }, [scenario.vulnerableCode, restart]);

  return {
    draft,
    setDraft,
    running,
    achieved,
    defended,
    state,
    pages,
    busy,
    error,
    compileError,
    tests,
    restart,
    navigate,
    victim,
    runTests,
    resetAll,
  };
}

export type SecurityLabApi = ReturnType<typeof useSecurityLab>;
