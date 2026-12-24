import { afterEach, describe, expect, it } from "vitest";
import { API_RETRY, API_STATES } from "../samples/api";
import { KEEP_OLD_NAME } from "../samples/architecture";
import { ROUTING_ROUTES } from "../samples/routing";
import { openLab, type TestLab } from "../testing/harness";
import type { ReactSample } from "../types";
import type { LabSession } from "./session";
import { isEmptyScreen } from "./status";

let lab: TestLab | undefined;
afterEach(() => lab?.session.close());

async function start(sample: ReactSample, files = {}): Promise<TestLab> {
  lab = await openLab(sample);
  lab.session.setFiles({ ...sample.files, ...sample.answer, ...files });
  await lab.settle();
  return lab;
}

describe("間違えたときの知らせ", () => {
  it("合うRouteの無いURLでは、エラーではなく、何も出ていないと知らせる", async () => {
    const { session, settle, state } = await start(ROUTING_ROUTES, ROUTING_ROUTES.files);
    expect(isEmptyScreen(state())).toBe(false);
    session.open("nothing");
    await settle();
    expect(state().url).toBe("/nothing");
    expect(isEmptyScreen(state())).toBe(true);
  });

  it("exportを付け忘れたフックを呼ぶと、exportとimportを見直すように案内する", async () => {
    const [path, code] = Object.entries({ ...API_RETRY.files, ...API_RETRY.answer }).find(([name]) => /\/use\w+\.ts$/.test(name)) ?? ["", ""];
    const { state } = await start(API_RETRY, { [path]: code.replaceAll("export function", "function") });
    expect(state().problems[0]?.hint).toContain("export");
  });

  it("止まらない通信は、途中で止めて知らせる", async () => {
    const { state } = await start(API_RETRY, {
      "src/App.tsx": `import { useEffect, useState } from 'react';
export default function App() {
  const [count, setCount] = useState(0);
  useEffect(() => { fetch('/api/users').then(() => setCount(count + 1)); });
  return <p>{count}</p>;
}
`,
    });
    expect(state().problems[0]?.code).toBe("request-loop");
  });

  it.each<[string, (session: LabSession) => void]>([
    ["再読み込み", (session) => session.reload()],
    ["APIの返事の切り替え", (session) => session.setMode("/api/users", "empty")],
    ["URL欄", (session) => session.open("/about")],
  ])("組み立てられないコードのまま、%sで画面を開き直しても、知らせは消えない。直すと消える", async (_, reopen) => {
    const { session, settle, state } = await start(API_STATES);
    const good = state().files;
    session.setFiles({ ...good, "src/App.tsx": "export default function App() {\n  return <p>a</div>;\n}\n" });
    const { problems } = state();
    expect(problems).toMatchObject([{ code: "jsx-close", line: 2 }]);
    reopen(session);
    await settle();
    expect(state().html).not.toBe("");
    expect(state().problems).toEqual(problems);
    session.setFiles(good);
    await settle();
    expect(state().problems).toEqual([]);
  });

  it("組み立てられないコードの間は、残っている前の画面を見て、ミッションを達成にしない", async () => {
    const { achieved, run, state } = await start(KEEP_OLD_NAME, KEEP_OLD_NAME.files);
    const [app, button] = ["src/App.tsx", "src/components/Button.tsx"];
    await run({ edit: { [button]: KEEP_OLD_NAME.answer[button] } });
    expect([...achieved]).toEqual(["alias"]);
    await run({ edit: { [app]: KEEP_OLD_NAME.files[app].replace('variant="primary"', 'variant="') } });
    expect(state().problems[0]?.phase).toBe("build");
    expect(state().html).toContain("保存する");
    expect([...achieved]).toEqual(["alias"]);
    await run({ edit: { [app]: KEEP_OLD_NAME.answer[app] } });
    expect([...achieved]).toEqual(["alias", "move"]);
  });

  it("返事が届かないのに受け止める所が無いときは、tryとcatchで囲むことを案内する", async () => {
    const { run, state } = await start(API_STATES, {
      "src/App.tsx": `import { useEffect, useState } from 'react';

export default function App() {
  const [error, setError] = useState<Error | null>(null);
  useEffect(() => {
    fetch('/api/users').catch(setError);
  }, []);
  if (error) throw error;
  return <p>一覧</p>;
}
`,
    });
    await run({ api: "/api/users", mode: "offline" });
    expect(state().problems[0]).toMatchObject({ message: "Failed to fetch", hint: expect.stringContaining("catch") });
  });
});
