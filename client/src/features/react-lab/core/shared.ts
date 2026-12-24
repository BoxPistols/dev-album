import type { Files, ReactSample } from "../types";

/** ポートフォリオの①〜③で、自分が書いた名前や作品を引き継ぐ。この端末のlocalStorageだけに残す */

export const SHARED_PREFIX = "react-lab-file:";

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const MAX_LENGTH = 20_000;

/** 保存した内容を重ねた、はじめのファイル */
export function withSaved(sample: ReactSample, store: Store): Files {
  const saved = (sample.shared ?? []).flatMap((path) => {
    const code = read(store, path);
    return code === null ? [] : [[path, code] as const];
  });
  return { ...sample.files, ...Object.fromEntries(saved) };
}

/** はじめと同じなら、何も残さない */
function save(sample: ReactSample, files: Files, store: Store): void {
  for (const [path, code] of Object.entries(files)) {
    try {
      if (code === sample.files[path] || code.length > MAX_LENGTH) store.removeItem(SHARED_PREFIX + path);
      else store.setItem(SHARED_PREFIX + path, code);
    } catch {
      // 保存できない設定のブラウザでは、このページの中だけで使う
    }
  }
}

/** 同じページに並んでいる枠。1つで書き換えたら、ほかの枠にも渡す */
const following = new Set<SharedLink>();

/** 1つの枠と、引き継ぐ内容をつなぐ */
export class SharedLink {
  /** この枠が最後に受け取った、または残した内容。これと違うときだけ、この枠で書き換えたとみなす */
  private known: Files;
  private receive: (files: Files) => void = () => {};

  constructor(
    private sample: ReactSample,
    private store: Store,
  ) {
    this.known = this.only(withSaved(sample, store));
  }

  /** ほかの枠で書き換えた内容を受け取る。戻り値を呼ぶとやめる */
  follow(receive: (files: Files) => void): () => void {
    this.receive = receive;
    following.add(this);
    return () => following.delete(this);
  }

  /** はじめのコードに、引き継いだ内容を重ねる */
  start = (): Files => ({ ...this.sample.files, ...this.known });

  /** 動いたことを確かめた内容を渡す。この枠で書き換えた分だけを残し、ほかの枠へ伝える */
  save(files: Files): void {
    const changed = Object.fromEntries(Object.entries(this.only(files)).filter(([path, code]) => code !== this.known[path]));
    if (Object.keys(changed).length === 0) return;
    this.known = { ...this.known, ...changed };
    save(this.sample, changed, this.store);
    following.forEach((other) => other !== this && other.take(changed));
  }

  private take(files: Files): void {
    const mine = this.only(files);
    if (Object.keys(mine).length === 0) return;
    this.known = { ...this.known, ...mine };
    this.receive(mine);
  }

  private only(files: Files): Files {
    return Object.fromEntries((this.sample.shared ?? []).flatMap((path) => (path in files ? [[path, files[path]]] : [])));
  }
}

/** 引き継ぐ内容そのものを書く枠か。この枠の「はじめから」だけが、書いた内容を消す */
export const isHome = ({ shared, open }: ReactSample): boolean => shared?.includes(open) === true;

function read(store: Store, path: string): string | null {
  try {
    return store.getItem(SHARED_PREFIX + path);
  } catch {
    return null;
  }
}
