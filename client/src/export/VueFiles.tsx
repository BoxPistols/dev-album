import { Fragment } from "react";
import type { VueFile } from "@/features/vue/core/types";

const languageOf = (name: string) => name.split(".").pop() ?? "text";

/** Vueの枠のファイルを、名前とコードで並べる（書き出し用） */
export default function VueFiles({ files }: { files: readonly VueFile[] }) {
  return files.map(({ name, code }) => (
    <Fragment key={name}>
      <p>{name}</p>
      <pre data-lang={languageOf(name)}>{code.trim()}</pre>
    </Fragment>
  ));
}
