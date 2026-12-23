import feedSource from "@tutorials/go/step-07-interfaces/feed.go?raw";
import cafe from "@tutorials/go/step-07-interfaces/samples/cafe.xml?raw";
import library from "@tutorials/go/step-07-interfaces/samples/library.xml?raw";
import photo from "@tutorials/go/step-07-interfaces/samples/photo.xml?raw";
import page from "@tutorials/go/step-08-errors/samples/page.xml?raw";
import { goItem } from "../core/go-source";

export const EXAMPLES = [
  { label: "RSS 2.0", value: cafe },
  { label: "Atom", value: library },
  { label: "RSS 1.0", value: photo },
  { label: "ふつうのページ", value: page },
];

/** 形を見分けるswitch */
export const SWITCH_SOURCE = goItem(feedSource, "switch root.Name.Local");

/** 最初の要素の名前。<?xml …?>とコメントとdoctypeは飛ばす */
export function rootName(text: string): string {
  const body = text.replace(/<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<![^>]*>/g, "");
  return /<(?:[\w.-]+:)?([\w.-]+)/.exec(body)?.[1] ?? "";
}

/** switchの中で、当てはまる行（1始まり） */
export function caseLine(root: string): number {
  const lines = SWITCH_SOURCE.split("\n");
  const at = lines.findIndex((line) => line.includes(`case "${root}"`));
  return (at < 0 ? lines.findIndex((l) => l.includes("default:")) : at) + 1;
}
