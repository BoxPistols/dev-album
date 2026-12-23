import csvSource from "@tutorials/rust/step-08-result/src/csv.rs?raw";
import { analyze } from "../core/meisai";
import { traceSplit } from "../split/trace";

/** src/csv.rsの`const DATE: &[&str] = &[…];`から、名前の一覧を取り出す */
function namesOf(list: string): string[] {
  const [, rest] = csvSource.split(`const ${list}: &[&str] = &[`);
  return [...rest.split("];")[0].matchAll(/"(.+?)"/g)].map(([, name]) => name);
}

/** アプリに要る列。src/csv.rsのfind_columnsが探す順に並べる */
export const ROLES = [
  { key: "date", label: "日付", names: namesOf("DATE") },
  { key: "shop", label: "店名", names: namesOf("SHOP") },
  { key: "yen", label: "金額", names: namesOf("YEN") },
] as const;

export type RoleKey = (typeof ROLES)[number]["key"];

export interface HeaderCheck {
  /** 使う列の番号。足りない列があると、そこから先は入らない */
  found: Partial<Record<RoleKey, number>>;
  /** Rustが返した、読めない理由 */
  error?: string;
}

export const splitHeader = (header: string) => traceSplit(header).at(-1)!.cells;

/** 2010年1月から2099年12月までの月で、番号を表せる列の数 */
const MAX_COLUMNS = 90 * 12;

/** i番目の列に入れる値。日付（2010年1月）・店名・金額（20101円）のどれとしても読める */
const probe = (i: number) => `${2010 + Math.floor(i / 12)} ${(i % 12) + 1}`;

/** Rustがprobeを読んだ値（2010-01、2010 1、20101）を、列の番号に戻す */
function columnOf(value: string | number): number {
  const digits = String(value).replace(/\D/g, "");
  return (Number(digits.slice(0, 4)) - 2010) * 12 + Number(digits.slice(4)) - 1;
}

function reasonOf(header: string): string | undefined {
  try {
    analyze(header);
    return undefined;
  } catch (error) {
    return (error as Error).message;
  }
}

/** 実物のRustに1行の明細を読ませ、返ってきた値から、どの列が使われたかを調べる */
export function checkHeader(header: string): HeaderCheck {
  const labels = ROLES.map((role) => role.label);
  const cells = splitHeader(header).slice(0, MAX_COLUMNS - labels.length);
  // 3つの列を後ろに足し、足りない列があっても、ほかの列の番号が分かるようにする
  const names = [...cells, ...labels].map((name) => `"${name}"`);
  const { months, shops } = analyze(
    [names.join(","), names.map((_, i) => probe(i)).join(",")].join("\n"),
  );
  const used: Record<RoleKey, number> = {
    date: columnOf(months[0].name),
    shop: columnOf(shops[0].name),
    yen: columnOf(months[0].yen),
  };
  const found: HeaderCheck["found"] = {};
  for (const { key } of ROLES) {
    // find_columnsは、足りない列があると、そこで終わる
    if (used[key] >= cells.length) break;
    found[key] = used[key];
  }
  return { found, error: reasonOf(header) };
}
