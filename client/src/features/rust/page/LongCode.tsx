import type { ComponentProps } from "react";
import { WriteCode } from "../ui/parts";

/** 長いファイルを、決まった高さの枠に収める。コピーのボタンは全体を写す */
export default function LongCode(props: ComponentProps<typeof WriteCode>) {
  return (
    <div className="[&_[role=region]]:max-h-96 [&_[role=region]]:overflow-y-auto">
      <WriteCode {...props} />
    </div>
  );
}
