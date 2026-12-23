import { useState, type ReactNode } from "react";
import { ArrowDownToLine, ArrowUpFromLine, MonitorCheck } from "lucide-react";
import Choices from "@/features/course/ui/Choices";
import CodeLines from "@/features/course/ui/CodeLines";
import LabFrame from "@/features/course/ui/LabFrame";
import { EXCHANGES, handlerOf } from "./requests";

const ITEMS = EXCHANGES.map((value) => ({ label: value.label, value }));

function Card({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof MonitorCheck;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="min-w-0 rounded-lg border border-border bg-card p-3">
      <p className="mb-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon size={14} aria-hidden="true" className="text-primary" />
        {title}
      </p>
      {children}
    </li>
  );
}

/** 画面の操作が、Goのどのコードに届き、何が返るかを見る */
export default function RequestMap() {
  const [exchange, setExchange] = useState(EXCHANGES[0]);
  const { method, path, body, status, reply, work, screen } = exchange;
  return (
    <LabFrame
      title="ボタンを押すと、Goのどこが動くか"
      hint="画面での操作を選ぶと、送るもの、動くコード、返ってくるものが変わります。"
    >
      <Choices
        label="画面での操作"
        items={ITEMS}
        value={exchange}
        onPick={setExchange}
      />
      <ol className="space-y-3">
        <Card icon={ArrowUpFromLine} title="画面から送る">
          <p className="break-all font-mono text-sm font-bold text-foreground">
            {method} {path}
          </p>
          {body && (
            <p className="mt-1 break-all font-mono text-xs text-foreground">
              {body}
            </p>
          )}
        </Card>
        <li className="min-w-0">
          <p className="mb-1.5 text-xs text-muted-foreground">
            server.goの、この部分が受け持つ
          </p>
          <CodeLines source={handlerOf(exchange)} />
          <p className="mt-1.5 text-sm text-foreground">{work}</p>
        </li>
        <Card icon={ArrowDownToLine} title="画面へ返す">
          <p className="break-words text-sm text-foreground">
            <strong className="font-mono">{status}</strong> {reply}
          </p>
        </Card>
      </ol>
      <p
        role="status"
        className="flex items-center gap-2 text-sm font-bold text-foreground"
      >
        <MonitorCheck
          size={16}
          aria-hidden="true"
          className="shrink-0 text-primary"
        />
        画面: {screen}
      </p>
    </LabFrame>
  );
}
