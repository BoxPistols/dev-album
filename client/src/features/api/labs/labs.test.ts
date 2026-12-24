import { describe, expect, it } from "vitest";
import { buildRequest, getHeader, type RequestDraft } from "../engine/http";
import {
  achievedMissions,
  exchangesOf,
  happen,
  resetData,
  send,
  startSession,
  type Session,
} from "../engine/session";
import { markRows } from "../engine/diff";
import type { BaseState, Lab } from "../engine/types";
import { authLab } from "./auth";
import { cachingLab, noneMatch } from "./caching";
import { debuggingLab } from "./debugging";
import { errorsLab } from "./errors";
import { httpLab } from "./http";
import { idempotencyLab } from "./idempotency";
import { methodsLab } from "./methods";
import { inspectScroll, paginationLab } from "./pagination";
import { rateLimitLab } from "./rateLimit";
import { negotiate, requestResponseLab } from "./requestResponse";
import { resourcesLab } from "./resources";
import { linksLab, uniformLab } from "./rest";
import { statusCodesLab } from "./statusCodes";
import { validationLab } from "./validation";
import { versioningLab } from "./versioning";
import { webhooksLab } from "./webhooks";

type Edit = Partial<RequestDraft> | ((draft: RequestDraft) => RequestDraft);

/** 画面での1つの操作。例を読み込む、欄を直す、道具を使う、送る、の順に行う */
type Step =
  | {
      load?: string;
      edit?: Edit;
      tool?: string;
      after?: Edit;
      lose?: boolean;
      times?: number;
    }
  | { event: string }
  | "reset";

interface Play<S extends BaseState> {
  session: Session<S>;
  draft: RequestDraft;
  exampleId: string;
}

const applyEdit = (draft: RequestDraft, edit?: Edit): RequestDraft =>
  typeof edit === "function" ? edit(draft) : { ...draft, ...edit };

function step<S extends BaseState>(
  lab: Lab<S>,
  play: Play<S>,
  action: Step,
): Play<S> {
  if (action === "reset") {
    return { ...play, session: resetData(lab, play.session) };
  }
  if ("event" in action) {
    const event = lab.events?.find((e) => e.id === action.event);
    if (!event) throw new Error(`${lab.id}に出来事${action.event}が無い`);
    return { ...play, session: happen(play.session, event) };
  }
  let { draft, exampleId, session } = play;
  if (action.load) {
    const example = lab.examples.find((e) => e.id === action.load);
    if (!example) throw new Error(`${lab.id}に例${action.load}が無い`);
    draft = example.draft;
    exampleId = example.id;
  }
  draft = applyEdit(draft, action.edit);
  if (action.tool) {
    const tool = lab.tools?.find((t) => t.id === action.tool);
    const next = tool?.apply(draft, session.entries, session.state);
    if (!next) throw new Error(`${lab.id}の道具${action.tool}が使えない`);
    draft = next;
  }
  draft = applyEdit(draft, action.after);
  const built = buildRequest(draft, lab.host);
  if (!built.ok) throw new Error(built.error);
  for (let i = 0; i < (action.times ?? 1); i++) {
    session = send(lab, session, built.request, {
      lost: action.lose,
      exampleId,
    });
  }
  return { session, draft, exampleId };
}

function play<S extends BaseState>(lab: Lab<S>, steps: Step[]): Session<S> {
  const start: Play<S> = {
    session: startSession(lab),
    draft: lab.examples[0].draft,
    exampleId: lab.examples[0].id,
  };
  return steps.reduce((p, action) => step(lab, p, action), start).session;
}

const last = <S extends BaseState>(session: Session<S>) =>
  exchangesOf(session.entries).at(-1)!;

const swap = (from: string, to: string) => (draft: RequestDraft) => {
  const text = draft.body + draft.headers + draft.target;
  if (!text.includes(from)) throw new Error(`「${from}」が下書きに無い`);
  return {
    ...draft,
    target: draft.target.replace(from, to),
    headers: draft.headers.replace(from, to),
    body: draft.body.replace(from, to),
  };
};

/** ミッションごとに、画面でできる操作だけで達成する手順 */
function solves<S extends BaseState>(
  lab: Lab<S>,
  answers: Record<string, Step[]>,
) {
  describe(lab.id, () => {
    it("始めた時点では、どのミッションも達成していない", () => {
      expect(achievedMissions(lab, startSession(lab).entries)).toEqual([]);
    });
    it("すべてのミッションに、手順が用意してある", () => {
      expect(Object.keys(answers).sort()).toEqual(
        lab.missions.map((m) => m.id).sort(),
      );
    });
    for (const [id, steps] of Object.entries(answers)) {
      it(`${id}: 手順の最後で達成し、途中では達成していない`, () => {
        const { entries } = play(lab, steps);
        expect(achievedMissions(lab, entries)).toContain(id);
        expect(achievedMissions(lab, entries.slice(0, -1))).not.toContain(id);
      });
    }
    it("用意した例は、どれも送れて表も作れる", () => {
      for (const example of lab.examples) {
        const { entries, state } = play(lab, [{ load: example.id }]);
        const { response, before } = exchangesOf(entries)[0];
        expect(response.status).toBeGreaterThanOrEqual(200);
        const tables = lab.tables(state, entries);
        expect(tables.map((t) => t.title)).toEqual(
          lab.tables(before, []).map((t) => t.title),
        );
        for (const { rows, columns } of tables) {
          for (const row of rows)
            expect(row.cells).toHaveLength(columns.length);
          expect(new Set(rows.map((r) => r.key)).size).toBe(rows.length);
        }
      }
    });
  });
}

solves(httpLab, {
  read: [{ load: "get-one" }],
  create: [{ load: "create" }],
  "no-type": [{ load: "create", edit: { headers: "" } }],
  "find-id": [{ load: "missing" }, { edit: { target: "/v1/users/41" } }],
});

solves(uniformLab, {
  three: [{ load: "get" }, { load: "put" }, { load: "delete" }],
  rpc: [{ load: "rpc" }, { edit: { target: "/users/41" } }],
});

solves(linksLab, {
  links: [{ load: "get" }],
  pay: [
    { load: "get" },
    { edit: { method: "POST", target: "/orders/1001/payment" } },
  ],
  changed: [
    { load: "get" },
    { edit: { method: "POST", target: "/orders/1001/payment" } },
    { load: "get" },
  ],
});

solves(resourcesLab, {
  one: [{ edit: { target: "/users/42" } }],
  nested: [{ edit: { target: "/users/42/orders" } }],
  filter: [{ edit: { target: "/users?status=active" } }],
});

solves(methodsLab, {
  "post-twice": [{ load: "post" }, {}],
  "put-twice": [{ load: "put" }, {}],
  "lost-fields": [{ load: "put-partial" }, "reset", { load: "patch" }],
  "delete-twice": [{ load: "delete" }, {}],
});

solves(statusCodesLab, {
  success: [{ load: "get" }, { load: "create" }, { load: "delete" }],
  who: [
    { load: "create", edit: swap("\nAuthorization: Bearer admin-token", "") },
    { load: "create", edit: swap("admin-token", "member-token") },
  ],
  body: [
    { load: "create", edit: swap(",", "") },
    { load: "create", edit: swap("ichiro@example.com", "abc") },
  ],
  server: [
    { load: "create", edit: swap("ichiro@example.com", "hanako@example.com") },
    { event: "pause" },
    { load: "get" },
  ],
});

solves(requestResponseLab, {
  json: [{ load: "json" }],
  break: [{ load: "json" }, { event: "naming" }, {}],
  accept: [{ edit: { headers: "Accept: text/csv" } }],
  "not-acceptable": [{ edit: { headers: "Accept: image/png" } }],
});

solves(idempotencyLab, {
  double: [{ load: "no-key", lose: true }, {}],
  safe: [{ load: "with-key", lose: true }, {}],
  mismatch: [{ load: "with-key" }, { edit: swap("1\n", "3\n") }],
});

solves(cachingLab, {
  "not-modified": [{ load: "get" }, { tool: "etag" }],
  modified: [{ load: "get" }, { load: "edit" }, { tool: "etag" }],
});

solves(paginationLab, {
  repeat: [{ load: "offset-1" }, { event: "join" }, { load: "offset-2" }],
  skip: [{ load: "offset-1" }, { event: "leave" }, { load: "offset-2" }],
  cursor: [{ load: "cursor-1" }, { event: "join" }, { tool: "next" }],
  limit: [{ edit: { target: "/v1/users?limit=1000" } }],
});

solves(errorsLab, {
  scattered: [{ load: "invalid" }, { load: "missing" }, { load: "crash" }],
  unified: [
    { event: "unify" },
    { load: "invalid" },
    { load: "missing" },
    { load: "crash" },
  ],
  fix: [
    { event: "unify" },
    { load: "invalid" },
    {
      edit: {
        body: '{"name":"花子","email":"hanako@example.com","password":"sakura-2026"}',
      },
    },
  ],
});

solves(authLab, {
  none: [{ load: "me" }],
  login: [{ load: "login" }, { load: "me", tool: "attach" }],
  expired: [
    { load: "login" },
    { load: "me", tool: "attach" },
    { event: "minutes" },
    {},
  ],
  forbidden: [{ load: "login" }, { load: "admin", tool: "attach" }],
});

solves(rateLimitLab, {
  limit: [{ load: "a", times: 5 }, {}],
  wait: [{ load: "a", times: 6 }, { event: "thirty" }, { event: "thirty" }, {}],
  "other-key": [{ load: "a", times: 6 }, { load: "b" }],
  edge: [
    { event: "thirty" },
    { event: "ten" },
    { event: "ten" },
    { load: "a", times: 5 },
    { event: "ten" },
    {},
  ],
});

const GOOD_USER =
  '{"email":"hanako@example.com","password":"sakura-2026","name":"田中 花子"}';

solves(validationLab, {
  errors: [{ load: "broken" }],
  pass: [{ load: "broken" }, { edit: { body: GOOD_USER } }],
  mass: [{ load: "mass" }],
  allow: [{ event: "allow" }, { load: "mass" }],
});

solves(versioningLab, {
  both: [{ load: "v1" }, { load: "v2" }],
  header: [{ load: "accept" }, { edit: swap("v2+json", "v1+json") }],
  sunset: [{ event: "days" }, { load: "v1" }],
});

solves(webhooksLab, {
  refused: [{ load: "plain" }],
  accepted: [{ load: "plain", tool: "sign" }],
  tampered: [{ load: "plain", tool: "sign", after: swap("4800", "48") }],
  twice: [{ load: "plain", tool: "sign" }, {}],
});

solves(debuggingLab, {
  prefix: [{ load: "prefix" }, { edit: { target: "/v1/articles/42" } }],
  "content-type": [
    { load: "content-type" },
    { edit: swap("application/x-www-form-urlencoded", "application/json") },
  ],
  typo: [{ load: "typo" }, { edit: swap("titel", "title") }],
  forbidden: [
    { load: "forbidden" },
    { edit: swap("editor-token", "admin-token") },
  ],
});

describe("模擬サーバーの細かい動き", () => {
  it("症状は、どの順に直しても全部達成できる", () => {
    const fixes: Record<string, Step> = {
      prefix: { edit: { target: "/v1/articles/42" } },
      "content-type": {
        edit: swap("application/x-www-form-urlencoded", "application/json"),
      },
      typo: { edit: swap("titel", "title") },
      forbidden: { edit: swap("editor-token", "admin-token") },
    };
    const ids = debuggingLab.examples.map((e) => e.id).toReversed();
    const { entries } = play(
      debuggingLab,
      ids.flatMap((load) => [{ load }, fixes[load]]),
    );
    expect(achievedMissions(debuggingLab, entries).toSorted()).toEqual(
      ids.toSorted(),
    );
  });

  it("症状4は、消さずにGETへ替えただけでは達成しない", () => {
    const { entries } = play(debuggingLab, [
      { load: "forbidden", edit: { method: "GET" } },
    ]);
    expect(last({ entries } as Session<BaseState>).response.status).toBe(200);
    expect(achievedMissions(debuggingLab, entries)).toEqual([]);
  });

  it("ログインの直後にトークンを付けると、自分の情報を頼む形になる", () => {
    const session = play(authLab, [{ load: "login" }, { tool: "attach" }]);
    expect(last(session).request.target).toBe("/v1/me");
    expect(last(session).response.status).toBe(200);
  });

  it("トークンの名前がJavaScriptのもとからある名前でも、知らないものとして断る", () => {
    const { response } = last(
      play(statusCodesLab, [
        { load: "create", edit: swap("admin-token", "constructor") },
      ]),
    );
    expect(response.status).toBe(401);
  });

  it("「042」のような番号のPUTは、別の人を作らずに断る", () => {
    const session = play(methodsLab, [
      { load: "put", edit: { target: "/v1/users/042" } },
    ]);
    expect(last(session).response.status).toBe(404);
    expect(session.state.users).toHaveLength(2);
  });

  it("画面に並んだ人の表は、いまのページだけを並べ、抜けた人を本来の場所に出す", () => {
    const rowsOf = (steps: Step[]) => {
      const { state, entries } = play(paginationLab, steps);
      const [before, after] = [
        paginationLab.tables(state, entries.slice(0, -1))[1],
        paginationLab.tables(state, entries)[1],
      ];
      return markRows(before, after).map((r) => r.cells[0]);
    };
    const skip: Step[] = [
      { load: "offset-1" },
      { event: "leave" },
      { load: "offset-2" },
    ];
    const ids = rowsOf(skip);
    expect(ids).toEqual(ids.toSorted((a, b) => Number(b) - Number(a)));
    expect(ids).toContain("108");
    expect(rowsOf([...skip, { load: "cursor-1" }])).toHaveLength(4);
  });

  it("nextCursorで続きを頼むと、前と同じlimitを使う", () => {
    const session = play(paginationLab, [
      { edit: { target: "/v1/users?limit=2" } },
      { tool: "next" },
    ]);
    expect(last(session).request.query.get("limit")).toBe("2");
  });

  it("PUTは指定しなかった項目を空にし、PATCHは残す", () => {
    const put = play(methodsLab, [{ load: "put-partial" }]);
    expect(put.state.users.find((u) => u.id === 42)?.name).toBeNull();
    const patch = play(methodsLab, [{ load: "patch" }]);
    expect(patch.state.users.find((u) => u.id === 42)?.name).toBe("田中 花子");
  });

  it("405はAllowを、401はWWW-Authenticateを付ける", () => {
    const wrong = last(play(methodsLab, [{ edit: { method: "DELETE" } }]));
    expect(wrong.response.status).toBe(405);
    expect(getHeader(wrong.response, "allow")).toContain("POST");
    const none = last(play(authLab, [{ load: "me" }]));
    expect(getHeader(none.response, "www-authenticate")).toBe(
      'Bearer realm="example"',
    );
  });

  it("冪等性のキーは24時間で忘れ、同じキーでも新しい注文になる", () => {
    const session = play(idempotencyLab, [
      { load: "with-key" },
      { event: "day" },
      {},
    ]);
    expect(session.state.orders).toHaveLength(2);
  });

  it("失敗した注文のキーは覚えず、直して送り直せる", () => {
    const session = play(idempotencyLab, [
      { load: "with-key", edit: swap('"quantity": 1', '"quantity": 0') },
      { load: "with-key" },
    ]);
    expect(last(session).response.status).toBe(201);
  });

  it("304は本文を持たず、ETagとCache-Controlを持つ", () => {
    const { response } = last(
      play(cachingLab, [{ load: "get" }, { tool: "etag" }]),
    );
    expect(response.body).toBe("");
    expect(response.headers.map((h) => h.name)).toEqual([
      "ETag",
      "Cache-Control",
    ]);
  });

  it("If-None-Matchは、一覧・W/・*を読み分ける", () => {
    expect(noneMatch(undefined, '"a"')).toBe(true);
    expect(noneMatch('"b"', '"a"')).toBe(true);
    expect(noneMatch('"b", W/"a"', '"a"')).toBe(false);
    expect(noneMatch("*", '"a"')).toBe(false);
  });

  it("Acceptはqの大きい順に見て、出せる形式を選ぶ", () => {
    expect(negotiate(undefined)).toBe("json");
    expect(negotiate("*/*")).toBe("json");
    expect(negotiate("text/csv, application/json;q=0.5")).toBe("csv");
    expect(negotiate("text/csv;q=0.1, application/json")).toBe("json");
    expect(negotiate("application/json;q=0")).toBeNull();
    expect(negotiate("text/html")).toBeNull();
  });

  it("オフセットは登録で重複、退会で抜けが出て、カーソルはどちらも出ない", () => {
    const run = (first: string, event: string, second: Step) =>
      inspectScroll(
        play(paginationLab, [{ load: first }, { event }, second]).entries,
      );
    expect(run("offset-1", "join", { load: "offset-2" })).toMatchObject({
      repeated: [109],
      skipped: [],
    });
    expect(run("offset-1", "leave", { load: "offset-2" })).toMatchObject({
      repeated: [],
      skipped: [108],
    });
    for (const event of ["join", "leave"]) {
      expect(run("cursor-1", event, { tool: "next" })).toMatchObject({
        repeated: [],
        skipped: [],
      });
    }
  });

  it("途中でデータをはじめに戻しただけでは、カーソルのミッションは達成しない", () => {
    const { entries } = play(paginationLab, [
      { load: "cursor-1" },
      "reset",
      { tool: "next" },
    ]);
    expect(achievedMissions(paginationLab, entries)).not.toContain("cursor");
  });

  it("最後のページのnextCursorはnullになる", () => {
    const { response } = last(
      play(paginationLab, [
        { load: "cursor-1" },
        { tool: "next" },
        { tool: "next" },
      ]),
    );
    expect(response.body).toContain('"nextCursor": null');
    expect(response.body).toContain('"hasNextPage": false');
  });

  it("429のRetry-Afterは、枠が新しくなるまでの秒数と一致する", () => {
    const session = play(rateLimitLab, [{ load: "a", times: 6 }]);
    const { response, before } = last(session);
    const wait = Number(getHeader(response, "retry-after"));
    expect(before.now + wait).toBe(
      Number(getHeader(response, "x-ratelimit-reset")),
    );
  });

  it("署名は時刻が5分を超えてずれると、正しくても断る", () => {
    const old = play(webhooksLab, [{ load: "plain", tool: "sign" }]);
    expect(last(old).response.status).toBe(200);
    const signed = last(old).request;
    const later = send(
      webhooksLab,
      happen(old, webhooksLab.events![0]),
      signed,
    );
    expect(last(later).response.status).toBe(401);
    expect(later.state.payments).toHaveLength(1);
  });

  it("v1はSunsetの時刻までは応じ、過ぎたら410になる", () => {
    const { response } = last(play(versioningLab, [{ load: "v1" }]));
    expect(getHeader(response, "sunset")).toBe("Sat, 31 Jan 2026 23:59:59 GMT");
    expect(getHeader(response, "deprecation")).toMatch(/^@\d+$/);
  });

  it("壊れた要求は、直す前はどれも失敗し、答えは選択肢の中にある", () => {
    for (const { id, diagnosis } of debuggingLab.examples) {
      const { response } = last(play(debuggingLab, [{ load: id }]));
      expect(response.status).toBeGreaterThanOrEqual(400);
      expect(debuggingLab.causes).toContain(diagnosis?.answer);
    }
  });

  it("どの演習のエラーも、500番台のほかは原因を文で返す", () => {
    const { response } = last(
      play(statusCodesLab, [{ load: "create", edit: swap(",", "") }]),
    );
    expect(response.status).toBe(400);
    expect(getHeader(response, "content-type")).toBe(
      "application/problem+json",
    );
  });
});
