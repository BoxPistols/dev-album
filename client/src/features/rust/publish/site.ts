// GitHubのユーザー名とリポジトリ名から決まる、URLとコマンド

/** 入力欄の値 */
export interface Names {
  owner: string;
  repo: string;
  /** GitHubへのつなぎ方 */
  via: "ssh" | "https";
}

export const INITIAL_NAMES: Names = { owner: "", repo: "meisai", via: "ssh" };

/** 名前が空か、使えない文字があるときに、代わりに見せる名前 */
const SAMPLE = { owner: "your-name", repo: "meisai" };

const RULES = { owner: /^[a-z\d-]+$/i, repo: /^[\w.-]+$/ };

/** 入れた名前。貼り付けたときに付く前後の空白は、見えないので除く */
const nameOf = (names: Names, key: keyof typeof RULES) => names[key].trim();

/** 使えない文字が入っているか。空は、まだ入れていないだけとみなす */
export const isInvalid = (names: Names, key: keyof typeof RULES) =>
  nameOf(names, key) !== "" && !RULES[key].test(nameOf(names, key));

export interface Site {
  owner: string;
  repo: string;
  /** 公開されるURLの、ホストのあとに付く名前。空ならホストだけのURLになる */
  folder: string;
  /** 公開されるURL */
  url: string;
  /** GitHubへ送るコマンド */
  push: string;
  /** リポジトリを作る画面。名前と公開の範囲が入った状態で開く */
  create: string;
}

export function siteOf(names: Names): Site {
  const pick = (key: keyof typeof RULES) =>
    RULES[key].test(nameOf(names, key)) ? nameOf(names, key) : SAMPLE[key];
  const owner = pick("owner");
  const repo = pick("repo");
  const remote =
    names.via === "ssh"
      ? `git@github.com:${owner}/${repo}.git`
      : `https://github.com/${owner}/${repo}.git`;
  const query = new URLSearchParams({ name: repo, visibility: "public" });
  const host = `${owner.toLowerCase()}.github.io`;
  // 「ユーザー名.github.io」という名前のリポジトリだけは、URLに名前が付かない
  const folder = repo.toLowerCase() === host ? "" : repo;
  return {
    owner,
    repo,
    folder,
    url: `https://${host}/${folder && `${folder}/`}`,
    push: [
      `git remote add origin ${remote}`,
      "git branch -M main",
      "git push -u origin main",
    ].join("\n"),
    create: `https://github.com/new?${query}`,
  };
}
