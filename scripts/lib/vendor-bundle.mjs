import { createHash } from "node:crypto";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");
const vendor = join(root, "client/public/vendor");
const preview = join(root, "client/src/lib/preview.ts");

/**
 * 自分でまとめたスクリプトを、client/public/vendor/へ書き出す。
 *
 * ブラウザは/vendor/のファイルを1年間取り直さない（vite.config.tsのpreview-vendor）。同じ名前のまま中身を変えると、
 * 前に開いた人には古いファイルが返る。名前に中身のハッシュを入れ、読み込む側（preview.ts）の名前も一緒に書き換える。
 * nameには、配布元の名前とバージョンをつないだもの（three-addons-0.160.1など）を渡す。
 */
export function writeVendorBundle(name, contents) {
  const own = new RegExp(`${name.replaceAll(".", "\\.")}(?:\\.[0-9a-f]{8})?\\.min\\.js`, "g");
  const file = `${name}.${createHash("sha256").update(contents).digest("hex").slice(0, 8)}.min.js`;
  for (const old of readdirSync(vendor)) if (old.replace(own, "") === "") rmSync(join(vendor, old));
  writeFileSync(join(vendor, file), contents);
  writeFileSync(preview, readFileSync(preview, "utf8").replace(own, file));
  process.stdout.write(`${file} ${(contents.length / 1024).toFixed(0)}KB\n`);
}
