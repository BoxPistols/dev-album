import { describe, expect, it, vi } from "vitest";
import {
  isAuthorizedCron,
  KEEPALIVE_KEY,
  touchRedis,
} from "../../../api/lib/keepalive";
import vercelConfig from "../../../vercel.json";

describe("isAuthorizedCron", () => {
  it("CRON_SECRETが未設定なら拒む", () => {
    expect(isAuthorizedCron(undefined, undefined)).toBe(false);
    expect(isAuthorizedCron("Bearer ", "")).toBe(false);
  });

  it("設定されていれば、Bearerの値が一致したときだけ通す", () => {
    expect(isAuthorizedCron("Bearer s3cret", "s3cret")).toBe(true);
    expect(isAuthorizedCron("Bearer wrong", "s3cret")).toBe(false);
    expect(isAuthorizedCron("s3cret", "s3cret")).toBe(false);
    expect(isAuthorizedCron(undefined, "s3cret")).toBe(false);
  });
});

describe("touchRedis", () => {
  it("固定キーに期限付きで書き込む", async () => {
    const set = vi.fn(async () => "OK");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- 必要なメソッドだけの偽物
    await touchRedis({ set } as any, new Date("2026-12-03T00:00:00Z"));
    expect(set).toHaveBeenCalledWith(
      KEEPALIVE_KEY,
      "2026-12-03T00:00:00.000Z",
      expect.objectContaining({ ex: expect.any(Number) }),
    );
  });
});

describe("vercel.json", () => {
  it("keepaliveを1日1回呼ぶ（Hobbyプランは1日1回まで）", () => {
    const cron = vercelConfig.crons?.find((c) => c.path === "/api/keepalive");
    expect(cron).toBeDefined();
    // 分と時が固定の数字であること＝1日1回
    expect(cron?.schedule).toMatch(/^\d{1,2} \d{1,2} \* \* \*$/);
  });
});
