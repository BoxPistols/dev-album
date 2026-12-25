// すべての演習を機械で検証する。演習を足すと自動で対象に入る。

import { describe, expect, it } from "vitest";
import { createDirectBackend } from "../engine/backend";
import { buildPageModel } from "../ui/pageView";
import { SCENARIOS } from "./index";
import { verifyScenario } from "./verify";

describe("演習の一覧", () => {
  it("idが重複していない", () => {
    const ids = SCENARIOS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

for (const scenario of SCENARIOS) verifyScenario(scenario);

describe("模擬ブラウザの「ページ内のリンク」", () => {
  it.each(
    SCENARIOS.flatMap((scenario) =>
      scenario.actors.map((actor) => ({ scenario, actor, id: scenario.id })),
    ),
  )("$id（$actor）: どのリンクを押しても404にならない", async (target) => {
    const { scenario, actor } = target;
    const start = scenario.startUrl[actor] as string;
    const backend = createDirectBackend();
    await backend.init(scenario.id, scenario.vulnerableCode);
    const notFound: string[] = [];
    let pressed = new Set<string>();
    const open = async (url: string) => {
      const page = await backend.request(actor, { url });
      if (page.response.status === 404) notFound.push(url);
      for (const { href } of buildPageModel(page.url, page.response, false)
        .links) {
        if (pressed.has(href)) continue;
        pressed.add(href);
        await open(href);
      }
    };
    await open(start);
    expect(pressed.size).toBeGreaterThan(0);
    // ログアウトの後は、ヘッダーのリンクが変わる
    await backend.request(actor, {
      method: "POST",
      url: new URL("/logout", start).href,
    });
    pressed = new Set();
    await open(start);
    expect(notFound).toEqual([]);
  });
});

describe("画面からの操作（Workerなしの窓口）", () => {
  it("初期化・リクエスト・達成判定・テストをひと通り呼べる", async () => {
    const backend = createDirectBackend();
    const scenario = SCENARIOS[0];
    expect(await backend.init(scenario.id, scenario.vulnerableCode)).toEqual({
      compileError: undefined,
    });
    const start = scenario.startUrl.attacker as string;
    const result = await backend.request("attacker", { url: start });
    expect(result.response.status).toBe(200);
    const snapshot = await backend.snapshot();
    expect(snapshot.state.network.length).toBeGreaterThan(0);
    expect(snapshot.achieved).toEqual([]);
    const outcomes = await backend.runTests(scenario.id, scenario.solutionCode);
    expect(outcomes.every((o) => o.pass)).toBe(true);
  });

  it("JWTの入力例のトークンが、準備で発行されるCookieと一致する", async () => {
    // 準備の手順や世界の時刻を変えると、固定の入力例がずれるため
    const backend = createDirectBackend();
    const scenario = SCENARIOS.find((s) => s.id === "jwt");
    expect(scenario).toBeTruthy();
    if (!scenario) return;
    await backend.init(scenario.id, scenario.vulnerableCode);
    const { state } = await backend.snapshot();
    const token = state.actors.attacker.cookies.find((c) => c.name === "token");
    const example = scenario.examples?.find(
      (e) => e.label === "bobの正規のトークン",
    );
    expect(token?.value).toBe(example?.value);
  });

  it("セッション固定の本文どおりに__Host-sidへ名前を変えても、全テストが通る", async () => {
    // ページのコード例と演習の判定がずれないようにする
    const scenario = SCENARIOS.find((s) => s.id === "session-fixation");
    expect(scenario).toBeTruthy();
    if (!scenario) return;
    const code = scenario.solutionCode.replace(
      "app.session({",
      "app.session({\n  name: '__Host-sid',",
    );
    expect(code).toContain("__Host-sid");
    const outcomes = await createDirectBackend().runTests(scenario.id, code);
    expect(outcomes.filter((o) => !o.pass)).toEqual([]);
  });

  it("__Host-sidへ名前を変えてもregenerateを省くと、Cookieを仕込むテストで落ちる", async () => {
    // 判定がsidの名前に固定されていると、改名しただけの脆弱なコードが誤って合格する
    const scenario = SCENARIOS.find((s) => s.id === "session-fixation");
    expect(scenario).toBeTruthy();
    if (!scenario) return;
    const code = scenario.solutionCode
      .replace("app.session({", "app.session({\n  name: '__Host-sid',")
      .replace("req.session.regenerate();", "");
    expect(code).toContain("__Host-sid");
    expect(code).not.toContain("regenerate");
    const outcomes = await createDirectBackend().runTests(scenario.id, code);
    expect(outcomes.find((o) => o.id === "cookie-planted")?.pass).toBe(false);
    expect(outcomes.find((o) => o.id === "unknown-url")?.pass).toBe(true);
  });

  it("__Host-sidへ名前を変えてURLからのIDを受け付けると、URLのテストで落ちる", async () => {
    // URLのテストが ?sid= に固定されていると、改名後の受け付けを見逃す
    const scenario = SCENARIOS.find((s) => s.id === "session-fixation");
    expect(scenario).toBeTruthy();
    if (!scenario) return;
    const code = scenario.solutionCode
      .replace("app.session({", "app.session({\n  name: '__Host-sid',")
      .replace("idFromQuery: false", "idFromQuery: true");
    expect(code).toContain("idFromQuery: true");
    const outcomes = await createDirectBackend().runTests(scenario.id, code);
    expect(outcomes.find((o) => o.id === "url-sid")?.pass).toBe(false);
  });

  it("コードの構文エラーを知らせる", async () => {
    const backend = createDirectBackend();
    const result = await backend.init(
      SCENARIOS[0].id,
      "app.get('/x', (req, res) => {",
    );
    expect(result.compileError).toBeTruthy();
  });
});
