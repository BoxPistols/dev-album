import type { ServerLibs } from "../libs";
import type { ToServer } from "../protocol";
import { keepScopeInThen } from "./context";
import { startServer } from "./index";

// Workerの中で動く入口。前に読み込んだreact19-server-….min.jsが、NextLabServerReactを用意している

const scope = globalThis as unknown as {
  NextLabServerReact: ServerLibs;
  onmessage: (event: MessageEvent<ToServer>) => void;
  postMessage: (message: unknown) => void;
};

keepScopeInThen();
const receive = startServer(scope.NextLabServerReact, (message) => scope.postMessage(message));
scope.onmessage = ({ data }) => receive(data);
