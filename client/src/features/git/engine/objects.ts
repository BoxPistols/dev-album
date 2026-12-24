import { sha1 } from "./sha1";
import type { Commit, Person, Stamp, Tree } from "./types";

const encoder = new TextEncoder();

function concat(parts: readonly Uint8Array[]): Uint8Array {
  const joined = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let at = 0;
  for (const part of parts) {
    joined.set(part, at);
    at += part.length;
  }
  return joined;
}

/** gitのオブジェクトの番号。種類と長さを頭に付けてからSHA-1を取る */
function objectHash(kind: "blob" | "tree" | "commit", body: Uint8Array) {
  return sha1(concat([encoder.encode(`${kind} ${body.length}\0`), body]));
}

const hexToBytes = (hex: string) =>
  Uint8Array.from(hex.match(/../g) ?? [], (pair) => parseInt(pair, 16));

export const blobHash = (content: string) =>
  objectHash("blob", encoder.encode(content));

const byBytes = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export function treeHash(tree: Tree): string {
  const entries = new Map<string, { mode: string; hash: string }>();
  const folders = new Map<string, Record<string, string>>();
  for (const [path, content] of Object.entries(tree)) {
    const slash = path.indexOf("/");
    if (slash < 0) {
      entries.set(path, { mode: "100644", hash: blobHash(content) });
      continue;
    }
    const folder = path.slice(0, slash);
    const inside = folders.get(folder) ?? {};
    inside[path.slice(slash + 1)] = content;
    folders.set(folder, inside);
  }
  for (const [name, inside] of folders)
    entries.set(name, { mode: "40000", hash: treeHash(inside) });
  // フォルダは、名前の後ろに/が付いているものとして並べる
  const key = (name: string) => (folders.has(name) ? `${name}/` : name);
  const body = [...entries]
    .sort(([a], [b]) => byBytes(key(a), key(b)))
    .flatMap(([name, { mode, hash }]) => [
      encoder.encode(`${mode} ${name}\0`),
      hexToBytes(hash),
    ]);
  return objectHash("tree", concat(body));
}

function zone(offset: number): string {
  const minutes = Math.abs(offset);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${offset < 0 ? "-" : "+"}${pad(Math.floor(minutes / 60))}${pad(minutes % 60)}`;
}

const signature = ({ name, email }: Person, { seconds, offset }: Stamp) =>
  `${name} <${email}> ${seconds} ${zone(offset)}`;

export function makeCommit(
  fields: Omit<Commit, "hash">,
  /** stashの記録だけは、最後に改行が付かない */
  ending = "\n",
): Commit {
  const body = [
    `tree ${treeHash(fields.tree)}`,
    ...fields.parents.map((parent) => `parent ${parent}`),
    `author ${signature(fields.author, fields.authored)}`,
    `committer ${signature(fields.committer, fields.committed)}`,
    "",
    `${fields.message}${ending}`,
  ].join("\n");
  return { ...fields, hash: objectHash("commit", encoder.encode(body)) };
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

/** git logのDateの形（Thu Dec 24 10:30:00 2026 +0900） */
export function formatDate({ seconds, offset }: Stamp): string {
  const local = new Date((seconds + offset * 60) * 1000);
  const time = local.toISOString().slice(11, 19);
  return `${DAYS[local.getUTCDay()]} ${MONTHS[local.getUTCMonth()]} ${local.getUTCDate()} ${time} ${local.getUTCFullYear()} ${zone(offset)}`;
}

export const short = (hash: string) => hash.slice(0, 7);

/** コミットメッセージの1行目 */
export const subject = (commit: Commit) => commit.message.split("\n")[0];
