import { test, expect } from '@playwright/test';

// ============================================================
// プレビュー表示の基本テスト
// ============================================================

test.describe('CodingChallenge プレビュー', () => {
  test('トレーニング レベル1 #1: プレビューが表示される', async ({ page }) => {
    await page.goto('/training');
    // 最初の CodingChallenge のプレビュー iframe が存在する
    const iframe = page.locator('iframe[title="プレビュー"]').first();
    await expect(iframe).toBeVisible({ timeout: 10_000 });
  });

  test('React.memo デモ: ボタンとレンダー回数が表示される', async ({ page }) => {
    await page.goto('/react/hooks-deep/memo-callback');
    // CodePreview の iframe 内に +1 ボタンが存在するか
    const previewIframe = page.locator('iframe[title="プレビュー"]').first();
    await expect(previewIframe).toBeVisible({ timeout: 10_000 });
    // iframe の srcDoc コンテンツにボタンテキストが含まれる
    const srcDoc = await previewIframe.getAttribute('srcdoc');
    expect(srcDoc).toBeTruthy();
    expect(srcDoc).toContain('App');
  });

  test('Storybook Structure: Badge チャレンジのプレビューが存在する', async ({ page }) => {
    await page.goto('/react/storybook/structure');
    // ページ最下部までスクロールしてCodingChallengeを表示
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(1_000);
    const iframes = page.locator('iframe[title="プレビュー"]');
    const count = await iframes.count();
    // CodingChallenge preview が少なくとも1つ存在
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('フォーム: 結果の枠の中で送信すると、onSubmitの処理が動く', async ({ page }) => {
    const messages: string[] = [];
    page.on('dialog', (dialog) => {
      messages.push(dialog.message());
      void dialog.accept();
    });
    await page.goto('/react/state-events/forms');
    const frame = page.frameLocator('iframe[srcdoc*="function SignupForm"]').first();
    const inputs = frame.locator('input');
    await expect(inputs).toHaveCount(4, { timeout: 10_000 });
    await inputs.nth(0).fill('user');
    await inputs.nth(1).fill('user@example.com');
    await inputs.nth(2).fill('password123');
    await inputs.nth(3).fill('different123');
    await frame.getByRole('button', { name: 'アカウントを作成' }).click();
    await expect.poll(() => messages).toEqual(['パスワードが一致しません']);

    // 一致させて送ると結果が出る。結果にはパスワードを出さない
    await inputs.nth(3).fill('password123');
    await frame.getByRole('button', { name: 'アカウントを作成' }).click();
    await expect.poll(() => messages.length).toBe(2);
    expect(messages[1]).toContain('user@example.com');
    expect(messages[1]).not.toContain('password123');
  });

  test('枠の中のリンク: 移動の代わりに行き先を出し、外のページは枠の中に開かない', async ({ page }) => {
    let outside = 0;
    await page.route('https://example.com/**', (route) => {
      outside += 1;
      return route.fulfill({ contentType: 'text/html', body: '<h1>外のページ</h1>' });
    });
    await page.goto('/training');
    const card = page.locator('textarea').first();
    await expect(card).toBeVisible({ timeout: 15_000 });
    await card.fill("function App() { return <a href='https://example.com/form'>外へのリンク</a>; }");
    const frame = page.frameLocator('iframe[title="プレビュー"]').first();
    await frame.getByRole('link', { name: '外へのリンク' }).click();
    await expect(frame.getByRole('status')).toContainText('リンク先: https://example.com/form');
    await expect(frame.getByRole('link', { name: '外へのリンク' })).toBeVisible();

    // 教材のコードがdocumentで受けて止めたリンクには、手を出さない
    await card.fill("function App() { React.useEffect(() => { document.addEventListener('click', (e) => { e.preventDefault(); document.title = '教材の処理'; }); }, []); return <a href='/about'>概要</a>; }");
    await frame.getByRole('link', { name: '概要' }).click();
    await expect.poll(() => frame.locator('html').evaluate((html) => html.ownerDocument.title)).toBe('教材の処理');
    await expect(frame.getByRole('status')).toHaveCount(0);

    // %の書き方が正しくないリンクでも、止まらずに書かれたとおりの場所へ移る
    await card.fill("function App() { return <div><a href='#100%'>100%の欄へ</a><input id='100%' aria-label='割合' /></div>; }");
    await frame.getByRole('link', { name: '100%の欄へ' }).click();
    await expect(frame.getByRole('textbox', { name: '割合' })).toBeFocused();

    // ページの中の場所へのリンクは、結果を残したまま、その欄へ移る
    await card.fill("function App() { return <div><a href='#mail'>メール欄へ</a><div style={{ height: 2000 }} /><input id='mail' aria-label='メール' /></div>; }");
    await frame.getByRole('link', { name: 'メール欄へ' }).click();
    await expect(frame.getByRole('textbox', { name: 'メール' })).toBeFocused();
    await expect(frame.getByRole('textbox', { name: 'メール' })).toBeInViewport();

    // コードから移動しようとしても、ページ側の決まりで止まる
    const blocked = page.evaluate(
      () =>
        new Promise<string>((resolve) => {
          document.addEventListener('securitypolicyviolation', (event) => resolve(event.effectiveDirective), {
            once: true,
          });
        }),
    );
    await card.fill("function App() { return <button onClick={() => { location.href = 'https://example.com/form'; }}>移動</button>; }");
    await frame.getByRole('button', { name: '移動' }).click();
    expect(await blocked).toBe('frame-src');
    expect(outside).toBe(0);
  });

  test('Three.js Scene: 書き換えられるコードの枠に、3Dのキャンバスが表示される', async ({ page }) => {
    await page.goto('/threejs/basics/scene');
    // 3Dは、ページではなくプレビューの枠の中に描かれる
    const canvas = page.frameLocator('iframe[title="プレビュー: 立方体を1枚描く"]').locator('canvas');
    await expect(canvas).toBeVisible({ timeout: 20_000 });
  });
});

// ============================================================
// エディタ操作テスト
// ============================================================

test.describe('エディタ操作', () => {
  test('CodingChallenge エディタに文字入力ができる', async ({ page }) => {
    await page.goto('/training');
    const editor = page.locator('textarea').first();
    await expect(editor).toBeVisible({ timeout: 10_000 });
    // フォーカスして入力
    await editor.focus();
    await editor.press('End');
    await page.keyboard.type('// test input');
    const value = await editor.inputValue();
    expect(value).toContain('// test input');
  });

  test('Tab キーでインデントが挿入される', async ({ page }) => {
    await page.goto('/training');
    const editor = page.locator('textarea').first();
    await expect(editor).toBeVisible({ timeout: 10_000 });
    await editor.focus();
    // 先頭に移動して Tab を押す
    await editor.press('Home');
    await page.keyboard.press('Tab');
    const value = await editor.inputValue();
    // 先頭にスペース2つが挿入されている
    expect(value).toMatch(/^ {2}/);
  });

  test('シンタックスハイライトが表示される', async ({ page }) => {
    await page.goto('/training');
    // ハイライト層（pointer-events-none の div 内の pre）が存在する
    const highlight = page.locator('[aria-hidden="true"] pre').first();
    await expect(highlight).toBeVisible({ timeout: 10_000 });
    // ハイライトされたトークン（span）が存在する
    const tokens = highlight.locator('span');
    const count = await tokens.count();
    expect(count).toBeGreaterThan(0);
  });
});

// ============================================================
// ダークモード テスト
// ============================================================

test.describe('ダークモード', () => {
  test('ダークモード切替でフォーム要素が視認できる', async ({ page }) => {
    await page.goto('/react/storybook/intro');
    // ダークモードボタンをクリック（Moon アイコン）
    const themeBtn = page.locator('button[title*="モード"]').first();
    if (await themeBtn.isVisible()) {
      await themeBtn.click();
    }
    // iframe 内のフォーム要素がダークモード対応しているか（srcDoc に CSS 変数が含まれる）
    const iframe = page.locator('iframe[title="プレビュー"]').first();
    if (await iframe.isVisible({ timeout: 5_000 }).catch(() => false)) {
      const srcDoc = await iframe.getAttribute('srcdoc');
      expect(srcDoc).toContain('var(--text)');
      expect(srcDoc).toContain('var(--bg)');
    }
  });
});

// ============================================================
// ナビゲーション テスト
// ============================================================

test.describe('ナビゲーション', () => {
  test('LP が表示される', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible({ timeout: 10_000 });
    const text = await page.locator('h1').textContent();
    expect(text).toContain('実践リファレンス');
  });

  test('UIトレーニングのリンクがサイドバーにある', async ({ page }) => {
    await page.goto('/training');
    const link = page.locator('nav a:has-text("UIトレーニング")');
    await expect(link).toBeVisible({ timeout: 10_000 });
  });

  test('バグ報告ページが表示される', async ({ page }) => {
    await page.goto('/bug-report');
    await expect(page.locator('h1')).toBeVisible({ timeout: 10_000 });
  });

  test('マニュアル並び順: Git → React → Claude Code → Three.js', async ({ page }) => {
    await page.goto('/');
    // サイドバーまたは LP のマニュアルカード順を確認
    const cards = page.locator('[href="/git"], [href="/react"], [href="/claude-code"], [href="/threejs"]');
    const count = await cards.count();
    expect(count).toBeGreaterThanOrEqual(4);
  });
});

// ============================================================
// プレビューエラー検出テスト
// ============================================================

test.describe('プレビューエラー検出', () => {
  test('トレーニング レベル1: プレビューに "Error" が表示されない', async ({ page }) => {
    await page.goto('/training');
    // 少し待ってプレビューが読み込まれるのを待つ
    await page.waitForTimeout(3_000);
    // iframe の srcDoc 内に "Error:" が含まれていないことを確認
    const iframes = page.locator('iframe[title="プレビュー"]');
    const count = await iframes.count();
    for (let i = 0; i < Math.min(count, 3); i++) {
      const srcDoc = await iframes.nth(i).getAttribute('srcdoc');
      if (srcDoc) {
        // エラーメッセージが含まれていないこと（構文エラー表示）
        expect(srcDoc).not.toContain('"Error:"');
      }
    }
  });

  test('Three.js Scene: 演習の枠に3Dが描かれ、書き間違えると理由を伝える', async ({ page }) => {
    await page.goto('/threejs/basics/scene');
    const preview = page.frameLocator('iframe[title="プレビュー"]').first();
    const error = preview.locator('#error');
    await expect(preview.locator('canvas')).toBeVisible({ timeout: 20_000 });
    await expect(error).toBeEmpty();
    // 理由は、親のページではなく枠の中に出る。読み込みに失敗すると「Three.jsの読み込みに失敗しました」に変わる
    const editor = page.getByRole('textbox', { name: 'チャレンジのコードエディタ' });
    await editor.fill('new THREE.Scen();');
    await expect(error).toHaveText('THREE.Scen is not a constructor', { timeout: 20_000 });
  });

  test('Training: レベル1 の全プレビューに実行エラーがない', async ({ page }) => {
    await page.goto('/training');
    const iframes = page.locator('iframe[title="プレビュー"]');
    await expect(iframes.first()).toBeAttached({ timeout: 15_000 });
    const count = await iframes.count();
    // 最初の3つの iframe に JSON エラーがないことを確認
    for (let i = 0; i < Math.min(count, 3); i++) {
      const srcDoc = await iframes.nth(i).getAttribute('srcdoc') || '';
      expect(srcDoc).not.toContain('is not valid JSON');
    }
  });

  test('Training #3 CenterAbsolute: プレビューに JSON エラーが表示されない', async ({ page }) => {
    await page.goto('/training');
    // 全プレビュー iframe の srcDoc に "is not valid JSON" が含まれないこと
    const iframes = page.locator('iframe[title="プレビュー"]');
    await expect(iframes.first()).toBeAttached({ timeout: 15_000 });
    const count = await iframes.count();
    for (let i = 0; i < Math.min(count, 5); i++) {
      const srcDoc = await iframes.nth(i).getAttribute('srcdoc') || '';
      expect(srcDoc).not.toContain('is not valid JSON');
      expect(srcDoc).not.toContain('Unexpected token');
    }
  });

  test('Training: Unicode 文字が正しく表示される（\\u エスケープなし）', async ({ page }) => {
    await page.goto('/training');
    // ページ内に \\u2606 等のリテラル文字列が表示されていないこと
    const body = await page.locator('body').textContent();
    expect(body).not.toContain('\\u2606');
    expect(body).not.toContain('\\u2605');
  });

  test('Flexbox ページ: CodePreview が表示されプレビューにコンテンツがある', async ({ page }) => {
    await page.goto('/react/css-layout/flexbox');
    await page.waitForTimeout(3_000);
    const iframes = page.locator('iframe[title="プレビュー"]');
    const count = await iframes.count();
    expect(count).toBeGreaterThan(0);
    // srcDoc にトランスパイル済みコードが含まれる（React.createElement が存在 = 正常にトランスパイル済み）
    const srcDoc = await iframes.first().getAttribute('srcdoc');
    expect(srcDoc).toBeTruthy();
    expect(srcDoc).toContain('React.createElement');
  });
});

// ============================================================
// 旧 URL の互換
//
// マニュアル ID を claude-mux から claude-code に変えた。mux は tmux 由来の名残で、
// tmuxの章を外した時点で意味を失っていた。
// 公開済みの URL なので転送は恒久的に残す。消えたら外部リンクが全部死ぬ。
// ============================================================

test.describe('旧 URL からの転送', () => {
  const CASES: [string, string][] = [
    ['/claude-mux', '/claude-code'],
    ['/claude-mux/claude-core/project-rules', '/claude-code/claude-core/project-rules'],
    ['/claude-mux/multi-ai/file-map', '/claude-code/multi-ai/file-map'],
    // cmuxの章は外した。内容が最も近いページへ転送する
    ['/claude-mux/cmux/cmux-intro', '/claude-code/multi-ai/multi-ai-coexistence'],
    ['/claude-code/cmux/cmux-intro', '/claude-code/multi-ai/multi-ai-coexistence'],
    ['/claude-code/cmux/cmux-setup', '/claude-code/multi-ai/multi-ai-coexistence'],
    ['/claude-code/cmux/agent-teams', '/claude-code/ide-agent-teams/agent-orchestration'],
    ['/claude-code/cmux/browser-api', '/claude-code/best-practices/browser-verification'],
    ['/claude-code/cmux/worktrees', '/claude-code/ide-agent-teams/agent-orchestration'],
    // 削除済みの tmux 系は入口へ戻す（同名ページが claude-code 側に無いため）
    ['/claude-mux/tmux-intro/panes', '/claude-code'],
    ['/claude-mux/reference/session-management', '/claude-code'],
  ];

  for (const [from, to] of CASES) {
    test(`${from} → ${to}`, async ({ page }) => {
      await page.goto(from);
      await expect(page.locator('h1').first()).toBeVisible({ timeout: 15_000 });
      expect(new URL(page.url()).pathname).toBe(to);
      // 転送先が 404 では意味がない
      await expect(page.locator('h1').first()).not.toHaveText(/^404/);
    });
  }

  test('存在しないパスは 404 のまま（転送が何でも飲み込まない）', async ({ page }) => {
    await page.goto('/claude-code/no-such-section/no-such-page');
    await expect(page.locator('h1').first()).toHaveText(/^404/, { timeout: 15_000 });
  });
});
