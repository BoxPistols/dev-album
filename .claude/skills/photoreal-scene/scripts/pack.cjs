// 別のリポジトリで使えるように、描画の部品を同梱したスキルのフォルダを作る。
//   node pack.cjs <出力先のフォルダ>
// dev-albumの中で実行する。部品の正本はclient/src/features/threejs/にあり、直したらもう一度作り直す
const fs = require('fs');
const path = require('path');
const out = process.argv[2];
if (!out) { console.error('使い方: node pack.cjs <出力先のフォルダ>'); process.exit(2); }

const skill = path.resolve(__dirname, '..');
const from = (() => {
  for (let dir = path.resolve(process.cwd()); ; dir = path.dirname(dir)) {
    if (fs.existsSync(path.join(dir, 'client/src/features/threejs/sea/stage.js'))) return dir;
    if (dir === path.dirname(dir)) { console.error('描画の部品が見つからない。dev-albumの中で実行する'); process.exit(2); }
  }
})();
const parts = path.join(from, 'client/src/features/threejs'), to = path.join(path.resolve(out), path.basename(skill));
if (fs.existsSync(to)) { console.error(`もうフォルダがある: ${to}`); process.exit(1); }
fs.cpSync(skill, to, { recursive: true, filter: (p) => !['evals', 'assets'].includes(path.relative(skill, p)) });

let count = 0;
const copy = (dir) => {
  for (const item of fs.readdirSync(path.join(parts, dir), { withFileTypes: true })) {
    const name = path.join(dir, item.name);
    if (item.isDirectory()) copy(name);
    // 描画の部品（.js）と、React Three Fiberの場面（.ts・.tsx）。教材の画面の部品とテスト、部品の一覧（index.ts）は入れない
    else if (dir && /\.(js|tsx?)$/.test(item.name) && !/\.test\.|^index\.ts$/.test(item.name)) {
      const target = path.join(to, 'assets/parts', name);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(path.join(parts, name), target);
      count++;
    }
  }
};
copy('');
const frame = path.join(parts, 'R3fDemo.tsx');
if (fs.existsSync(frame)) { fs.copyFileSync(frame, path.join(to, 'assets/parts/R3fDemo.tsx')); count++; }   // R3Fの場面を載せる枠の見本
// 灯台と港の模型は、短いデモの土台の後につなぐ。土台はTypeScriptの中の文字列なので、取り出して1つのファイルにする
const stage = fs.readFileSync(path.join(parts, 'stage.ts'), 'utf8').replace(/^export const (\w+)(: \w+)? =/gm, 'const $1 =');
fs.writeFileSync(path.join(to, 'assets/parts/stage.js'), new Function(`${stage}\nreturn STAGE;`)()); count++;
const vendor = path.join(from, 'client/public/vendor'), three = fs.readdirSync(vendor).find((f) => /^three-[\d.]+\.min\.js$/.test(f));
fs.copyFileSync(path.join(vendor, three), path.join(to, 'assets', three));   // 撮影に使う、r160のグローバル版（MIT License）
// 部品の中に公開コードの写しがある（乱数のpcg3）。ライセンスの文は、部品といっしょに持ち出す
fs.copyFileSync(path.join(parts, 'LICENSE-pcg3d.txt'), path.join(to, 'assets/LICENSE-pcg3d.txt'));
console.log(`${to}  部品${count}個と${three}を同梱`);
