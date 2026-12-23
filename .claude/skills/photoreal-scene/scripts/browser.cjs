// Playwrightを探して、ブラウザを立ち上げる。ほかのスクリプトから使う。
// 既定のブラウザが入っていない環境では、環境変数CHROMIUM_PATHで実行ファイルを指す
const find = () => {
  for (const name of ['playwright', '@playwright/test', 'playwright-core']) {
    for (const from of [process.cwd(), __dirname]) {
      try { return require(require.resolve(name, { paths: [from] })); } catch { /* 次の候補を試す */ }
    }
    try { return require(name); } catch { /* 次の候補を試す */ }
  }
  console.error('Playwrightが見つからない。作業しているフォルダにplaywrightを入れてから、もう一度実行する');
  return process.exit(2);
};
const { chromium } = find();

async function launch(options = {}) {
  const places = process.env.CHROMIUM_PATH
    ? [{ executablePath: process.env.CHROMIUM_PATH }]
    : [{}, { executablePath: '/opt/pw-browsers/chromium' }, { channel: 'chrome' }];   // 既定の場所、クラウドの作業環境、普段使いのChrome
  let reason = null;
  for (const place of places) {
    try { return await chromium.launch({ ...options, ...place }); } catch (error) { reason = reason || error; }
  }
  console.error(`ブラウザを立ち上げられない。CHROMIUM_PATHで実行ファイルを指定する\n${String(reason.message).split('\n')[0]}`);
  return process.exit(2);
}
module.exports = { launch };
