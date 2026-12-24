// 打ち間違えたコマンドに、近い名前を返す。gitのhelp.cと同じ数え方をする。

/** git 2.43の「git --list-cmds=main」 */
export const GIT_COMMANDS: readonly string[] =
  `add am annotate apply archive bisect blame branch bugreport bundle cat-file check-attr check-ignore check-mailmap check-ref-format checkout checkout--worker checkout-index cherry cherry-pick clean clone column commit commit-graph commit-tree config count-objects credential credential-cache credential-cache--daemon credential-store daemon describe diagnose diff diff-files diff-index diff-tree difftool difftool--helper fast-export fast-import fetch fetch-pack filter-branch fmt-merge-msg for-each-ref for-each-repo format-patch fsck fsck-objects fsmonitor--daemon gc get-tar-commit-id grep hash-object help hook http-backend http-fetch http-push imap-send index-pack init init-db instaweb interpret-trailers log ls-files ls-remote ls-tree mailinfo mailsplit maintenance merge merge-base merge-file merge-index merge-octopus merge-one-file merge-ours merge-recursive merge-recursive-ours merge-recursive-theirs merge-resolve merge-subtree merge-tree mergetool mktag mktree multi-pack-index mv name-rev notes pack-objects pack-redundant pack-refs patch-id pickaxe prune prune-packed pull push quiltimport range-diff read-tree rebase receive-pack reflog remote remote-ext remote-fd remote-ftp remote-ftps remote-http remote-https repack replace request-pull rerere reset restore rev-list rev-parse revert rm send-pack sh-i18n--envsubst shell shortlog show show-branch show-index show-ref sparse-checkout stage stash status stripspace submodule submodule--helper subtree switch symbolic-ref tag unpack-file unpack-objects update-index update-ref update-server-info upload-archive upload-archive--writer upload-pack var verify-commit verify-pack verify-tag version web--browse whatchanged worktree write-tree`.split(
    " ",
  );

/** 「git help」で最初に並ぶ、よく使うコマンド */
const COMMON = new Set(
  "clone init add mv restore rm bisect diff grep log show status branch commit merge rebase reset switch tag fetch pull push".split(
    " ",
  ),
);

const SWAP = 0;
const SUBSTITUTE = 2;
const INSERT = 1;
const DELETE = 3;
/** この数より離れている名前は、候補に出さない */
const FLOOR = 7;

/** 打ち間違いの重さ。隣り合う文字の入れ替わりは、0と数える */
export function typoCost(typed: string, name: string): number {
  let older: number[] = [];
  let last = Array.from({ length: name.length + 1 }, (_, j) => j * INSERT);
  for (let i = 0; i < typed.length; i++) {
    const row = [(i + 1) * DELETE];
    for (let j = 0; j < name.length; j++) {
      let cost = last[j] + (typed[i] === name[j] ? 0 : SUBSTITUTE);
      const swapped =
        i > 0 && j > 0 && typed[i - 1] === name[j] && typed[i] === name[j - 1];
      if (swapped) cost = Math.min(cost, older[j - 1] + SWAP);
      row.push(Math.min(cost, last[j + 1] + DELETE, row[j] + INSERT));
    }
    older = last;
    last = row;
  }
  return last[name.length];
}

/** 近い名前。近い順で、同じ近さは名前の順 */
export function similarCommands(typed: string): string[] {
  const scored = GIT_COMMANDS.map((name) => ({
    name,
    cost:
      COMMON.has(name) && name.startsWith(typed)
        ? 0
        : typoCost(typed, name) + 1,
  })).sort((a, b) => a.cost - b.cost || (a.name < b.name ? -1 : 1));
  const best = scored.find(({ cost }) => cost > 0);
  if (!best || best.cost >= FLOOR) return [];
  return scored
    .filter(({ cost }) => cost === 0 || cost === best.cost)
    .map(({ name }) => name);
}

/** 日本語の助けに出す1つ。よく使うコマンドを先に選ぶ */
export function likelyCommand(typed: string): string | undefined {
  const names = similarCommands(typed);
  return names.find((name) => COMMON.has(name)) ?? names[0];
}
