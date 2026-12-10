/**
 * OSの選択で本文を出し分けるページを、macOSとWindowsの両方で描画するための状態。
 * 描画は1ページずつ順に行うので、モジュールの変数で足りる。
 */
export type OsVariant = "mac" | "windows";

export const OS_LABELS: Record<OsVariant, string> = {
  mac: "macOSの場合",
  windows: "Windowsの場合",
};

let current: OsVariant = "mac";
let wasRead = false;

export function beginRender(os: OsVariant): void {
  current = os;
  wasRead = false;
}

/** ページがOSの選択を読んだら記録する。読まなかったページは1回の描画で済ませる */
export function readOs(): OsVariant {
  wasRead = true;
  return current;
}

export function osWasRead(): boolean {
  return wasRead;
}

/** 最長共通部分列の表。a[i:]とb[j:]に共通して現れるブロックの数 */
function commonLengths(a: string[], b: string[]): number[][] {
  const table = Array.from({ length: a.length + 1 }, () => Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  return table;
}

/**
 * 2つのOSで描画した本文（ブロックの並び）を1つにまとめる。
 * 同じブロックは1回だけ出し、違う部分だけを「macOSの場合」「Windowsの場合」に分けて並べる。
 * 全文を2回並べると、OSに関係しない大半の本文が重複する。
 */
export function mergeOsVariants(mac: string[], windows: string[]): string[] {
  const table = commonLengths(mac, windows);
  const out: string[] = [];
  let onlyMac: string[] = [];
  let onlyWindows: string[] = [];
  const flush = () => {
    if (onlyMac.length > 0) out.push(`**${OS_LABELS.mac}**`, ...onlyMac);
    if (onlyWindows.length > 0) out.push(`**${OS_LABELS.windows}**`, ...onlyWindows);
    onlyMac = [];
    onlyWindows = [];
  };
  let i = 0;
  let j = 0;
  while (i < mac.length || j < windows.length) {
    if (i < mac.length && j < windows.length && mac[i] === windows[j]) {
      flush();
      out.push(mac[i]);
      i++;
      j++;
    } else if (j >= windows.length || (i < mac.length && table[i + 1][j] >= table[i][j + 1])) {
      onlyMac.push(mac[i++]);
    } else {
      onlyWindows.push(windows[j++]);
    }
  }
  flush();
  return out;
}
