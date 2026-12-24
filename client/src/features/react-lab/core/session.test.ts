import { afterEach, describe, expect, it } from "vitest";
import { API_RETRY } from "../samples/api";
import { ROUTING_ROUTES } from "../samples/routing";
import { openLab, type TestLab } from "../testing/harness";
import type { ReactSample } from "../types";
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
});
