import { Check, Copy, SquareTerminal, X } from "lucide-react";
import { COPY_FAILED, useCopy } from "@/hooks/useCopy";
import { PLACES } from "./places";

/** ターミナルで打つコマンドと、実際に動かした結果 */
export default function Terminal({
  run: { cmd, output },
  prompt = "$",
}: {
  /** cmdは、改行で区切ると続けて打つコマンドになる */
  run: { cmd: string; output?: string };
  /** 行の頭に出る印。PowerShellでは>にして、変数の$と見分ける */
  prompt?: "$" | ">";
}) {
  const { status, copy } = useCopy();
  return (
    <figure className="not-prose overflow-hidden rounded-lg border border-border bg-[#1e1e2e] text-[#cdd6f4]">
      <figcaption className="flex items-center justify-between gap-2 border-b border-[#313244] bg-[#181825] px-4 py-0.5">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#45475a] px-2.5 py-0.5 text-xs font-medium">
          <SquareTerminal size={13} aria-hidden="true" />
          {PLACES.terminal.label}
        </span>
        <button
          type="button"
          onClick={() => void copy(cmd)}
          aria-label={status === "copied" ? "コピーしました" : status === "failed" ? COPY_FAILED : "コマンドをコピー"}
          className="-mr-2 inline-flex size-11 items-center justify-center rounded transition-colors duration-150 hover:bg-[#313244] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#cdd6f4]"
        >
          {status === "copied" ? (
            <Check size={16} className="text-[#a6e3a1]" />
          ) : status === "failed" ? (
            <X size={16} className="text-[#f38ba8]" />
          ) : (
            <Copy size={16} />
          )}
        </button>
      </figcaption>
      <pre
        tabIndex={0}
        role="group"
        aria-label={`${output ? "コマンドと結果" : "コマンド"}: ${cmd}`}
        className="overflow-x-auto p-4 font-mono text-sm leading-relaxed focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#cdd6f4]"
      >
        <code>
          {cmd.split("\n").map((line) => (
            <span key={line} className="block font-bold text-[#a6e3a1]">
              <span aria-hidden="true" className="select-none">
                {prompt}{" "}
              </span>
              {line}
            </span>
          ))}
          {output}
        </code>
      </pre>
    </figure>
  );
}
