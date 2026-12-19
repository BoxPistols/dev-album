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
  /** すべてのテストに通ったコード。下書きがこれと同じあいだだけ「防御 完了」と表示する */
  defendedCode: string | null;
}

/** テストの結果と、そのとき試したコード */
interface TestRun {
  code: string;
  outcomes: TestOutcome[];
}

const STORAGE_PREFIX = "security-lab:";

/** 画面を離れて窓口を閉じたあとに戻ってきた結果。時間切れとは別に扱う */
class LabDisposedError extends Error {
  constructor() {
    super("演習の画面が閉じられました");
    this.name = "LabDisposedError";
  }
}

function load(id: string, fallback: string): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + id);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedProgress> & {
        defended?: unknown;
      };
      const code = typeof parsed.code === "string" ? parsed.code : fallback;
      return {
        code,
        achieved: Array.isArray(parsed.achieved)
          ? parsed.achieved.map(String)
          : [],
        // 以前の記録（defended: true）は、保存されていたコードで通ったものとして読む
        defendedCode:
          typeof parsed.defendedCode === "string"
            ? parsed.defendedCode
            : parsed.defended === true
              ? code
              : null,
      };
    }
  } catch {
    // 読めない記録は無視して最初から始める
  }
  return { code: fallback, achieved: [], defendedCode: null };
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
  const [defendedCode, setDefendedCode] = useState(saved.defendedCode);
  const [state, setState] = useState<LabState | null>(null);
  const [pages, setPages] = useState<Record<Actor, ActorPage>>({
    attacker: { url: scenario.startUrl.attacker ?? "", response: null },
    victim: { url: scenario.startUrl.victim ?? "", response: null },
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [compileError, setCompileError] = useState<string | null>(null);
  const [testRun, setTestRun] = useState<TestRun | null>(null);
  // 結果は試したコードにひも付ける。テストのあとで書き換えたら、古い結果は今の下書きのものとして出さない
  const tests = testRun && testRun.code === draft ? testRun.outcomes : null;
  const defended = defendedCode !== null && defendedCode === draft;

  /** いまのマウントの印。アンマウントでnullになり、StrictModeの再マウントでは別の印になる */
  const mountRef = useRef<object | null>(null);
  /** 世界を作り直した回数。通信のidは世界ごとに数え直すので、画面が新旧を見分けるのに使う */
  const generationRef = useRef(0);
  const [generation, setGeneration] = useState(0);

  // 呼び出す時点と結果が戻った時点の両方で、ownerのマウントのままかを確かめる窓口を返す
  const backend = (owner: object | null = mountRef.current): LabBackend => {
    if (!owner || mountRef.current !== owner) throw new LabDisposedError();
    backendRef.current ??= createBackend();
    const target = backendRef.current;
    const own = <T>(promise: Promise<T>): Promise<T> =>
      promise.then(
        (value) => {
          if (mountRef.current !== owner) throw new LabDisposedError();
          return value;
        },
        (error: unknown) => {
          if (mountRef.current !== owner) throw new LabDisposedError();
          throw error;
        },
      );
    return {
      init: (...args) => own(target.init(...args)),
      request: (...args) => own(target.request(...args)),
      victim: (...args) => own(target.victim(...args)),
      snapshot: () => own(target.snapshot()),
      runTests: (...args) => own(target.runTests(...args)),
      dispose: () => target.dispose(),
    };
  };

  useEffect(() => {
    mountRef.current = {};
    return () => {
      mountRef.current = null;
      backendRef.current?.dispose();
      backendRef.current = null;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_PREFIX + scenario.id,
        JSON.stringify({
          code: draft,
          achieved,
          defendedCode,
        } satisfies SavedProgress),
      );
    } catch {
      // 保存できない環境（プライベートブラウズなど）では記録を残さない
    }
  }, [scenario.id, draft, achieved, defendedCode]);

  const refresh = useCallback(async (owner?: object | null) => {
    const snapshot = await backend(owner).snapshot();
    setState(snapshot.state);
    setGeneration(generationRef.current);
    setAchieved((previous) =>
      Array.from(new Set([...previous, ...snapshot.achieved])),
    );
    return snapshot.state;
  }, []);

  const openStart = useCallback(async (owner?: object | null) => {
    const next: Record<Actor, ActorPage> = {
      attacker: { url: scenario.startUrl.attacker ?? "", response: null },
      victim: { url: scenario.startUrl.victim ?? "", response: null },
    };
    for (const actor of scenario.actors) {
      const url = scenario.startUrl[actor];
      if (!url) continue;
      const result = await backend(owner).request(actor, { url });
      next[actor] = { url: result.url, response: result.response };
    }
    setPages(next);
    await refresh(owner);
  }, [scenario, refresh]);

  /**
   * 初期ページの表示まで済んだ最後のコード。時間切れでWorkerが止まると世界も消えるので、これで作り直す。
   * 初期ページで止まったコードで作り直すと、また止まるため
   */
  const lastGoodRef = useRef<string | null>(null);

  const guard = useCallback(
    async <T>(run: (owner: object) => Promise<T>): Promise<T | undefined> => {
      const owner = mountRef.current;
      if (!owner) return undefined;
      const stale = (e: unknown) =>
        e instanceof LabDisposedError || mountRef.current !== owner;
      setBusy(true);
      setError(null);
      try {
        return await run(owner);
      } catch (e) {
        // 画面を離れたことによる中断は、時間切れとして作り直さない
        if (stale(e)) return undefined;
        const message = e instanceof Error ? e.message : String(e);
        setError(message);
        if (e instanceof LabTimeoutError) {
          const fallback = lastGoodRef.current ?? scenario.vulnerableCode;
          try {
            // 復旧の途中で再マウントされても、古い操作が新しいマウントの窓口を使わないようownerを渡す
            const result = await backend(owner).init(scenario.id, fallback);
            if (mountRef.current !== owner) return undefined;
            generationRef.current += 1;
            setRunning(fallback);
            setCompileError(result.compileError ?? null);
            await openStart(owner);
            if (mountRef.current !== owner) return undefined;
            lastGoodRef.current = fallback;
          } catch (recoverError) {
            if (stale(recoverError)) return undefined;
            setError(
              `${message}（元の状態にも戻せませんでした。「最初に戻す」で作り直してください）`,
            );
          }
        }
        return undefined;
      } finally {
        if (mountRef.current === owner) setBusy(false);
      }
    },
    [scenario.id, scenario.vulnerableCode, openStart],
  );

  /** 世界を作り直す。codeを渡すとそのコードでサーバーを動かす */
  const restart = useCallback(
    (code: string) =>
      guard(async (owner) => {
        const result = await backend(owner).init(scenario.id, code);
        generationRef.current += 1;
        setRunning(code);
        setCompileError(result.compileError ?? null);
        await openStart(owner);
        lastGoodRef.current = code;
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
      guard(async (owner) => {
        const result = await backend(owner).request(actor, {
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
        await refresh(owner);
        return result;
      }),
    [guard, pages, refresh],
  );

  const victim = useCallback(
    (actionId: string, input: string) =>
      guard(async (owner) => {
        await backend(owner).victim(actionId, input);
        const latest = await refresh(owner);
        const last = [...latest.network]
          .reverse()
          .find(
            (entry) => entry.actor === "victim" && entry.kind === "navigate",
          );
        if (last) {
          // 接続できなかったときは移動しないので、試みたURLを出す
          const url =
            last.response.status === 0
              ? last.request.url
              : latest.actors.victim.url;
          setPages((previous) => ({
            ...previous,
            victim: { url, response: last.response },
          }));
        }
      }),
    [guard, refresh],
  );

  const draftRef = useRef(draft);
  draftRef.current = draft;

  const runTests = useCallback(
    () =>
      guard(async (owner) => {
        const code = draft;
        const outcomes = await backend(owner).runTests(scenario.id, code);
        // テスト中に書き換えたら、結果は今の下書きのものではないので使わない
        if (draftRef.current !== code) {
          setError(
            "テストの実行中にコードが変わりました。もう一度テストを実行してください",
          );
          return undefined;
        }
        setTestRun({ code, outcomes });
        if (outcomes.every((o) => o.pass)) setDefendedCode(code);
        return outcomes;
      }),
    [guard, scenario.id, draft],
  );

  const resetAll = useCallback(() => {
    setDraft(scenario.vulnerableCode);
    setTestRun(null);
    setAchieved([]);
    setDefendedCode(null);
    void restart(scenario.vulnerableCode);
  }, [scenario.vulnerableCode, restart]);

  return {
    draft,
    setDraft,
    running,
    achieved,
    defended,
    state,
    generation,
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
