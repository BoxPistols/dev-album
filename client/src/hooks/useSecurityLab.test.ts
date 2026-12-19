import { describe, it, expect, beforeEach, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { SCENARIOS } from "@/features/security/labs";

// jsdomにはWorkerが無いので、同じスレッドで動かす窓口に差し替える
vi.mock("@/features/security/engine/backend", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/features/security/engine/backend")>();
  return { ...actual, createBackend: () => actual.createDirectBackend() };
});

const { useSecurityLab } = await import("./useSecurityLab");

const scenario = SCENARIOS.find((s) => s.id === "sql-login") ?? SCENARIOS[0];

describe("useSecurityLab", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("テストのあとで下書きを書き換えると、古い結果と防御の完了を出さない", async () => {
    const { result } = renderHook(() => useSecurityLab(scenario));
    await waitFor(() => expect(result.current.state).not.toBeNull());

    act(() => result.current.setDraft(scenario.solutionCode));
    await act(async () => {
      await result.current.runTests();
    });
    expect(result.current.tests?.every((t) => t.pass)).toBe(true);
    expect(result.current.defended).toBe(true);

    act(() => result.current.setDraft(`${scenario.solutionCode}\n// 書き換え`));
    expect(result.current.tests).toBeNull();
    expect(result.current.defended).toBe(false);
    const saved = JSON.parse(
      window.localStorage.getItem(`security-lab:${scenario.id}`) ?? "{}",
    );
    expect(saved.defendedCode).toBe(scenario.solutionCode);

    // テストしたコードに戻せば、その結果をまた出す
    act(() => result.current.setDraft(scenario.solutionCode));
    expect(result.current.defended).toBe(true);
    expect(result.current.tests).not.toBeNull();
  });

  it("以前の形式の記録（defended: true）は保存されたコードで通ったものとして読む", async () => {
    window.localStorage.setItem(
      `security-lab:${scenario.id}`,
      JSON.stringify({
        code: scenario.solutionCode,
        achieved: [],
        defended: true,
      }),
    );
    const { result } = renderHook(() => useSecurityLab(scenario));
    expect(result.current.defended).toBe(true);
    await waitFor(() => expect(result.current.state).not.toBeNull());
  });
});
