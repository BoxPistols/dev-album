// 端末の中のGitHub。push・pull・cloneの相手になる。
import { makeCommit } from "./objects";
import type { Person, Server, Stamp, World } from "./types";

/** 「git@github.com:taro/my-site.git」と「https://github.com/taro/my-site.git」の、taro/my-siteの部分 */
export function slugOf(url: string): string | undefined {
  return /^(?:git@github\.com:|ssh:\/\/git@github\.com\/|https:\/\/github\.com\/)([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(
    url,
  )?.[1];
}

export function serverAt(world: World, url: string): Server | undefined {
  const slug = slugOf(url);
  return slug === undefined ? undefined : world.servers[slug];
}

export const withServer = (
  world: World,
  slug: string,
  server: Server,
): World => ({ ...world, servers: { ...world.servers, [slug]: server } });

/** 出力に出るURL。ユーザー名（git@）は省かれる */
export const shownUrl = (url: string) => url.replace(/^git@/, "");

/** Fromの後ろに出るURL。最後の.gitも省かれる */
export const fromUrl = (url: string) =>
  shownUrl(url)
    .replace(/\/$/, "")
    .replace(/\.git$/, "");

export interface GitHubEdit {
  branch: string;
  path: string;
  /** いまの中身から、新しい中身を作る */
  change: (content: string) => string;
  message: string;
  by: Person;
}

/** GitHubの上で、ファイルを直してコミットする。ほかの人の作業を表すのに使う */
export function editOnGitHub(
  world: World,
  slug: string,
  edit: GitHubEdit,
  now: Stamp,
): World {
  const server = world.servers[slug];
  const parent = server.branches[edit.branch];
  const tree = parent ? server.commits[parent].tree : {};
  const made = makeCommit({
    tree: { ...tree, [edit.path]: edit.change(tree[edit.path] ?? "") },
    parents: parent ? [parent] : [],
    author: edit.by,
    authored: now,
    committer: edit.by,
    committed: now,
    message: edit.message,
  });
  return withServer(world, slug, {
    commits: { ...server.commits, [made.hash]: made },
    branches: { ...server.branches, [edit.branch]: made.hash },
  });
}
