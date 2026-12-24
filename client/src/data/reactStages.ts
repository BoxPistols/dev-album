import type { ChallengeStage } from '@/components/CodingChallenge';

/**
 * コードの断片を書くReactの問題に、動かして見るための部品を足す。
 * 関数だけ・CSSだけの問題は、単独では画面に何も出ない。書いたコードを使う小さな画面を足して、
 * 空欄を埋めると表示や動きが変わるところまで見せる。
 *
 * 足した画面が無くても問題のコードは正しく読めるように、問題のコードそのものには手を加えない。
 * 加える必要があるとき（端末の設定やカテゴリの切り替え）は、その場所にコメントを書く。
 */

const BASE_CSS = `
body{padding:36px 20px 20px;}
.stage-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;}
.stage-note{font-size:12px;color:var(--text-muted);}
.stage-list{list-style:none;margin-top:12px;}
.stage-list li{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border);}
`;

/**
 * 白い背景を前提に書かれたCSSの問題で、暗いテーマのときも文字が読めるようにする。
 * 枠の地はテーマに合わせたまま、見本だけを明るい台紙に載せる
 */
const LIGHT_CSS = `${BASE_CSS}
#root,.stage-light body{--text:#1f2937;--text-muted:#4b5563;--border:#d1d5db;--bg:#fff;--bg-muted:#f3f4f6;background:#f8fafc;color:#1f2937;}
#root{padding:16px;border-radius:8px;}
`;

/**
 * 決めた幅の枠の中に描く部品。@media (max-width: …)は枠の幅で切り替わるので、
 * スマートフォンの幅とPCの幅を、画面の大きさを変えずに見比べられる
 */
const WIDTH_FRAME = `
function WidthFrame({ width, height, children }) {
  const ref = React.useRef(null);
  const [root, setRoot] = React.useState(null);
  const [scale, setScale] = React.useState(1);
  React.useEffect(() => {
    const doc = ref.current.contentDocument;
    doc.documentElement.className = 'stage-light';
    const box = doc.createElement('div');
    doc.body.appendChild(box);
    setRoot(box);
    // 縮めすぎると文字が読めないので、6割までにして、はみ出す分は横にスクロールさせる
    const fit = () => setScale(Math.max(0.6, Math.min(1, (ref.current.closest('figure').clientWidth - 2) / width)));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  React.useEffect(() => {
    if (!root) return;
    const css = Array.from(document.styleSheets).map((sheet) => Array.from(sheet.cssRules).map((rule) => rule.cssText).join(' ')).join(' ');
    const style = root.ownerDocument.createElement('style');
    style.textContent = css + ' body{padding:12px;}';
    root.ownerDocument.head.replaceChildren(style);
  });
  return (
    <figure style={{ marginBottom: 16 }}>
      <figcaption className="stage-note">幅{width}pxの画面</figcaption>
      <div tabIndex={0} style={{ overflowX: 'auto', overflowY: 'hidden', border: '1px solid var(--border)', borderRadius: 8 }}>
        <div style={{ width: width * scale, height: height * scale, overflow: 'hidden' }}><iframe ref={ref} title={'幅' + width + 'pxの画面'} style={{ width, height, border: 0, transform: 'scale(' + scale + ')', transformOrigin: '0 0' }} /></div>
      </div>
      {root && ReactDOM.createPortal(children, root)}
    </figure>
  );
}
`;

export const tableScrollStage: ChallengeStage = {
  build: (css) => ({
    css: LIGHT_CSS + '.table-wrapper{border:1px solid var(--border);} th,td{padding:8px 12px;text-align:left;border-bottom:1px solid #e5e7eb;font-size:13px;white-space:nowrap;}\n' + css,
    code: `function App() {
  const months = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月'];
  const rows = [['東京', 42], ['大阪', 35], ['福岡', 28]];
  return (
    <div>
      <p className="stage-note" style={{ marginBottom: 8 }}>表を横にスクロールすると、左端の列が残る。</p>
      <div className="table-wrapper" tabIndex={0} role="region" aria-label="月ごとの売上">
        <table>
          <thead><tr><th>店舗</th>{months.map((m) => <th key={m}>{m}</th>)}</tr></thead>
          <tbody>{rows.map(([name, base]) => (
            <tr key={name}><td>{name}</td>{months.map((m, i) => <td key={m}>{base + i * 3}万円</td>)}</tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}`,
  }),
};

export const tableCardStage: ChallengeStage = {
  build: (css) => ({
    css: LIGHT_CSS + 'table{width:100%;border-collapse:collapse;} th,td{padding:8px;text-align:left;font-size:13px;}\n' + css,
    code: WIDTH_FRAME + `
function PriceTable() {
  const rows = [['ノート', '320円', 'あり'], ['ペン', '150円', 'なし']];
  const heads = ['商品', '価格', '在庫'];
  return (
    <table className="responsive-table">
      <thead><tr>{heads.map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((row) => (
        <tr key={row[0]}>{row.map((cell, i) => <td key={i} data-label={heads[i]}>{cell}</td>)}</tr>
      ))}</tbody>
    </table>
  );
}
function App() {
  return (
    <div>
      <WidthFrame width={340} height={330}><PriceTable /></WidthFrame>
      <WidthFrame width={780} height={140}><PriceTable /></WidthFrame>
    </div>
  );
}`,
  }),
};

export const storyStage: ChallengeStage = {
  note: 'Badge本体と、Storyの一覧を出す小さなStorybookを足している。',
  build: (code) => ({
    css: BASE_CSS,
    code: `function Badge({ variant, size, children }) {
  const tones = { info: ['#dbeafe', '#1e40af'], success: ['#dcfce7', '#166534'], warning: ['#fef3c7', '#92400e'], error: ['#fee2e2', '#991b1b'] };
  const tone = tones[variant];
  if (!tone) return <span style={{ border: '1px dashed currentColor', padding: '2px 8px' }}>variantが無いので、見た目が決まらない</span>;
  return <span style={{ background: tone[0], color: tone[1], borderRadius: 999, fontWeight: 600, padding: size === 'md' ? '4px 12px' : '0 8px', fontSize: size === 'md' ? 14 : 11 }}>{children}</span>;
}
${code}
function App() {
  const stories = { Info, Success, Warning, Error };
  const [name, setName] = React.useState('Info');
  const args = stories[name].args;
  return (
    <div>
      <p style={{ fontWeight: 600, marginBottom: 8 }}>{meta.title}</p>
      <div className="stage-row">{Object.keys(stories).map((key) => (
        <button key={key} aria-pressed={key === name} onClick={() => setName(key)} style={key === name ? { borderColor: 'var(--text-accent)', color: 'var(--text-accent)' } : undefined}>{key}</button>
      ))}</div>
      <div style={{ padding: '24px 12px', margin: '12px 0', border: '1px solid var(--border)', borderRadius: 8, textAlign: 'center' }}>{React.createElement(meta.component, args)}</div>
      <p className="stage-note">args: {JSON.stringify(args)}</p>
    </div>
  );
}`,
  }),
};

export const vanillaExtractStage: ChallengeStage = {
  note: 'vanilla-extractのstyle()と同じ考え方で、オブジェクトからCSSを作る短い関数を足している。',
  build: (code) => ({
    css: LIGHT_CSS,
    code: `var __css = '';
function style(rule) {
  const kebab = (key) => key.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
  const line = (key, value) => '  ' + kebab(key) + ': ' + (typeof value === 'number' ? value + 'px' : value) + ';';
  const plain = Object.entries(rule).filter(([, v]) => typeof v !== 'object');
  const nested = Object.entries(rule).filter(([, v]) => typeof v === 'object');
  __css = '.card_1a2b3c {\\n' + plain.map(([k, v]) => line(k, v)).join('\\n') + '\\n}' +
    nested.map(([sel, body]) => '\\n.card_1a2b3c' + sel + ' {\\n' + Object.entries(body).map(([k, v]) => line(k, v)).join('\\n') + '\\n}').join('');
  return 'card_1a2b3c';
}
${code}
function App() {
  return (
    <div>
      <style>{__css}</style>
      <div className={card}>このカードにマウスを乗せると、影が濃くなる。</div>
      <p className="stage-note" style={{ marginTop: 16 }}>書き出されるCSS</p>
      <pre style={{ fontSize: 12, whiteSpace: 'pre-wrap' }}>{__css}</pre>
    </div>
  );
}`,
  }),
};

export const tokenSwatchStage: ChallengeStage = {
  build: (css) => ({
    css: LIGHT_CSS + css,
    code: `function App() {
  const read = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const colors = ['--color-primary', '--color-success', '--color-danger'];
  const spaces = ['--spacing-sm', '--spacing-md', '--spacing-lg'];
  return (
    <div>
      {colors.map((name) => (
        <p key={name} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, marginBottom: 6 }}>
          <span style={{ width: 24, height: 24, border: '1px solid #9ca3af', borderRadius: 'var(--radius-sm)', background: 'var(' + name + ')' }} />
          <code>{name}</code> {read(name) || '定義が無い'}
        </p>
      ))}
      {spaces.map((name) => (
        <p key={name} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, marginBottom: 6 }}>
          <span style={{ width: 'var(' + name + ')', height: 12, background: '#64748b' }} />
          <code>{name}</code> {read(name) || '定義が無い'}
        </p>
      ))}
      <div style={{ marginTop: 12, background: '#fff', border: '2px solid var(--color-primary)', borderRadius: 'var(--radius-lg)', padding: 'var(--spacing-md)' }}>3つのトークンを使ったカード</div>
    </div>
  );
}`,
  }),
};

export const emotionStage: ChallengeStage = {
  build: (code) => ({
    css: LIGHT_CSS,
    code: `${code}
${WIDTH_FRAME}
function App() {
  return (
    <div>
      <WidthFrame width={340} height={90}><ResponsiveCard>paddingは16px</ResponsiveCard></WidthFrame>
      <WidthFrame width={780} height={110}><ResponsiveCard>768px以上の画面では、paddingが24pxに広がる</ResponsiveCard></WidthFrame>
    </div>
  );
}`,
  }),
};

export const cssModulesStage: ChallengeStage = {
  note: 'CSS Modulesの代わりに、composesを読んでクラス名を並べる処理を足している。',
  build: (css) => {
    // CSS Modulesと同じく、composesは取り除き、継承元のクラス名を後ろに並べる
    const names: Record<string, string> = {};
    for (const [, name, body] of css.matchAll(/\.([\w-]+)\s*\{([^}]*)\}/g)) {
      const base = body.match(/composes:\s*([\w-]+)/)?.[1];
      names[name] = [name, base].filter(Boolean).join(' ');
    }
    return {
      css: LIGHT_CSS + css.replace(/composes:[^;]*;/g, ''),
      code: `const styles = ${JSON.stringify(names)};
function App() {
  return (
    <div>
      <div className={styles.card}>
        <span className={styles.tag}>新着</span>
        <p style={{ marginTop: 8 }}>マウスを乗せると、カードが4px上がる。</p>
      </div>
      <p className="stage-note" style={{ marginTop: 16 }}>styles.tagの中身: {styles.tag}</p>
    </div>
  );
}`,
    };
  },
};

export const themeProviderStage: ChallengeStage = {
  note: 'Contextと、OSの設定を読むgetSystemTheme()を足している。保存先は、この枠の中だけのlocalStorageに置き換えている。',
  build: (code) => ({
    css: BASE_CSS + ':root{--card:#fff;--ink:#1f2937;} .dark{--card:#18181b;--ink:#e4e4e7;}',
    code: `const ThemeContext = createContext(null);
const __saved = {};
const localStorage = { getItem: (key) => __saved[key] ?? null, setItem: (key, value) => { __saved[key] = String(value); } };
const getSystemTheme = () => (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
${code}
function Panel() {
  const { theme, setTheme } = useContext(ThemeContext);
  return (
    <div>
      <div className="stage-row">{['system', 'light', 'dark'].map((name) => (
        <button key={name} aria-pressed={theme === name} onClick={() => setTheme(name)} style={theme === name ? { borderColor: 'var(--text-accent)', color: 'var(--text-accent)' } : undefined}>{name}</button>
      ))}</div>
      <div style={{ background: 'var(--card)', color: 'var(--ink)', border: '1px solid var(--border)', borderRadius: 8, padding: 16, margin: '12px 0' }}>テーマが当たるカード</div>
      <p className="stage-note">theme: {theme} ／ 保存した値: {__saved.theme ?? 'まだ無い'} ／ htmlのクラス: {document.documentElement.className || 'なし'}</p>
    </div>
  );
}
function App() {
  const [, redraw] = useState(0);
  // htmlのクラスはReactの外にあるので、書き換わったら描き直して表示を合わせる
  useEffect(() => {
    const observer = new MutationObserver(() => redraw((n) => n + 1));
    observer.observe(document.documentElement, { attributes: true });
    return () => observer.disconnect();
  }, []);
  return <ThemeProvider><Panel /></ThemeProvider>;
}`,
  }),
};

export const tokenThemeStage: ChallengeStage = {
  build: (css) => ({
    css: BASE_CSS + css,
    code: `function App() {
  const [dark, setDark] = useState(false);
  const [on, setOn] = useState(false);
  const [, setTick] = useState(0);
  const names = ['--color-primary', '--color-error', '--spacing-4', '--radius-md', '--duration-fast'];
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); setTick((n) => n + 1); }, [dark]);
  const read = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '定義が無い';
  return (
    <div>
      <button aria-pressed={dark} onClick={() => setDark(!dark)}>{dark ? 'ライトに戻す' : '.darkを付ける'}</button>
      <div style={{ background: dark ? '#18181b' : '#fff', color: dark ? '#e4e4e7' : '#1f2937', border: '1px solid var(--border)', margin: '12px 0', padding: 'var(--spacing-4)', borderRadius: 'var(--radius-md)' }}>
        <p style={{ color: 'var(--color-primary)', fontWeight: 700 }}>primaryの文字</p>
        <p style={{ color: 'var(--color-error)', fontWeight: 700 }}>errorの文字</p>
        <button onClick={() => setOn(!on)} style={{ marginTop: 8, background: dark ? '#27272a' : '#f3f4f6', color: 'inherit', transform: on ? 'translateX(80px)' : 'none', transition: 'transform var(--duration-fast)' }}>押すと動く</button>
      </div>
      {names.map((name) => <p key={name} className="stage-note"><code>{name}</code>: {read(name)}</p>)}
    </div>
  );
}`,
  }),
};

export const mediaQueryStage: ChallengeStage = {
  note: '枠の幅を変えるボタンを足している。',
  build: (code) => ({
    css: BASE_CSS,
    code: `${code}
function App() {
  const isNarrow = useMediaQuery('(max-width: 240px)');
  // 結果の枠そのものの幅を変える。枠の中のmatchMediaは、枠の幅を画面の幅として答える
  const resize = (width) => { window.frameElement.style.width = width; };
  useEffect(() => resize('100%'), []);
  return (
    <div>
      <p style={{ fontSize: 13 }}><code>(max-width: 240px)</code></p>
      <p style={{ fontSize: 24, fontWeight: 700 }}>{String(isNarrow)}</p>
      <div className="stage-row" style={{ marginTop: 12 }}>
        <button onClick={() => resize('220px')}>枠を狭くする</button>
        <button onClick={() => resize('100%')}>元の幅に戻す</button>
      </div>
    </div>
  );
}`,
  }),
};

export const memoStage: ChallengeStage = {
  note: '5,000個の数値と、絞り込みの計算を数える仕組みを足している。',
  build: (code) => ({
    css: BASE_CSS + 'ul{max-height:120px;overflow:auto;margin:8px 0 0 20px;font-size:13px;}',
    code: `${code}
var __runs = 0;
const __numbers = Array.from({ length: 5000 }, (_, i) => (i * 7919) % 10000);
// filterが呼ばれた回数を数える。useMemoが効いていれば、親を描き直しても増えない
__numbers.filter = function (...args) { __runs += 1; return Array.prototype.filter.apply(this, args); };
function App() {
  const [count, setCount] = useState(0);
  const runs = useRef(null);
  useEffect(() => {
    const timer = setInterval(() => { if (runs.current) runs.current.textContent = String(__runs); }, 150);
    return () => clearInterval(timer);
  }, []);
  return (
    <div>
      <NumberFilter numbers={__numbers} />
      <div className="stage-row" style={{ marginTop: 12 }}>
        <button onClick={() => setCount(count + 1)}>親を描き直す（{count}回）</button>
        <span className="stage-note">絞り込みの計算: <span ref={runs}>0</span>回</span>
      </div>
    </div>
  );
}`,
  }),
};

export const contextStage: ChallengeStage = {
  note: 'useTheme()とuseLanguage()で値を受け取る部品を足している。',
  build: (code) => ({
    css: BASE_CSS,
    code: `${code}
function ThemePanel() {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === 'dark';
  return (
    <div style={{ background: dark ? '#18181b' : '#fff', color: dark ? '#e4e4e7' : '#1f2937', border: '1px solid var(--border)', borderRadius: 8, padding: 16 }}>
      <p>theme: {theme}</p>
      <button onClick={toggleTheme} style={{ marginTop: 8 }}>テーマを切り替える</button>
    </div>
  );
}
function LanguagePanel() {
  const { language, setLanguage } = useLanguage();
  return (
    <div style={{ marginTop: 12 }}>
      <p>{language === 'ja' ? 'こんにちは' : 'Hello'}</p>
      <button onClick={() => setLanguage(language === 'ja' ? 'en' : 'ja')} style={{ marginTop: 8 }}>言語を切り替える</button>
    </div>
  );
}
function App() {
  // 言語のContextまで書いたときは、そちらの部品も出す
  const hasLanguage = typeof LanguageProvider === 'function' && typeof useLanguage === 'function';
  return <div><ThemeProvider><ThemePanel /></ThemeProvider>{hasLanguage && <LanguageProvider><LanguagePanel /></LanguageProvider>}</div>;
}`,
  }),
};

export const fetchStage: ChallengeStage = {
  note: '通信は、1.5秒待って3人分を返す代わりのfetchに置き換えている。',
  build: (code) => ({
    css: BASE_CSS + 'ul{margin-left:20px;}',
    code: `var __log = [];
var __onLog = () => {};
const __write = (text) => { __log = [...__log, text]; __onLog(__log); };
const fetch = (url, { signal } = {}) => new Promise((resolve, reject) => {
  __write('通信を始めた');
  const timer = setTimeout(() => {
    __write('データが届いた');
    resolve({ ok: true, json: async () => [{ id: 1, name: '青木' }, { id: 2, name: '井上' }, { id: 3, name: '上田' }] });
  }, 1500);
  if (signal) signal.addEventListener('abort', () => {
    clearTimeout(timer);
    __write('通信を中止した');
    reject(new DOMException('中止', 'AbortError'));
  });
});
${code}
function App() {
  const [shown, setShown] = useState(true);
  const [log, setLog] = useState(__log);
  useEffect(() => { __onLog = setLog; setLog(__log); }, []);
  return (
    <div>
      <button onClick={() => setShown(!shown)}>{shown ? '一覧を外す' : '一覧を出す'}</button>
      <div style={{ minHeight: 90, margin: '12px 0' }}>{shown && <UserList />}</div>
      <p className="stage-note">読み込みの途中で外すと、通信が中止になる。</p>
      <ol style={{ margin: '4px 0 0 20px', fontSize: 12 }}>{log.slice(-4).map((text, i) => <li key={i}>{text}</li>)}</ol>
    </div>
  );
}`,
  }),
};

export const cartStage: ChallengeStage = {
  build: (code) => ({
    css: BASE_CSS,
    code: `${code}
function App() {
  const [state, dispatch] = useReducer(cartReducer, { items: [{ id: 1, name: 'ノート', price: 320, quantity: 1 }] });
  const shop = [{ id: 1, name: 'ノート', price: 320 }, { id: 2, name: 'ペン', price: 150 }];
  const total = state.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return (
    <div>
      <div className="stage-row">{shop.map((p) => (
        <button key={p.id} onClick={() => dispatch({ type: 'add', payload: p })}>{p.name}を足す</button>
      ))}</div>
      <ul className="stage-list">{state.items.map((item) => (
        <li key={item.id}>
          <span>{item.name}</span>
          <span className="stage-row">
            <button aria-label={item.name + 'を1つ増やす'} onClick={() => dispatch({ type: 'updateQuantity', payload: { id: item.id, quantity: item.quantity + 1 } })}>＋</button>
            <span>{item.quantity}</span>
            <button onClick={() => dispatch({ type: 'remove', payload: item.id })}>削除</button>
          </span>
        </li>
      ))}</ul>
      <p style={{ marginTop: 12, fontWeight: 700 }}>合計 {total.toLocaleString()}円</p>
    </div>
  );
}`,
  }),
};

export const badgeStage: ChallengeStage = {
  libs: ['tailwind'],
  build: (code) => ({
    css: BASE_CSS,
    code: `${code}
function App() {
  const [color, setColor] = useState('blue');
  const [size, setSize] = useState('sm');
  return (
    <div>
      <div className="stage-row">
        <label>color <select value={color} onChange={(e) => setColor(e.target.value)}>{['blue', 'green', 'red'].map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>size <select value={size} onChange={(e) => setSize(e.target.value)}>{['sm', 'md'].map((s) => <option key={s}>{s}</option>)}</select></label>
      </div>
      <p style={{ margin: '20px 0' }}><Badge label="新着" color={color} size={size} /></p>
      <code style={{ fontSize: 12 }}>{'<Badge label="新着" color="' + color + '" size="' + size + '" />'}</code>
    </div>
  );
}`,
  }),
};

export const actionStateStage: ChallengeStage = {
  note: '結果の枠はReact 18で動くため、useActionStateとformのactionは、同じ使い方の代わりの部品に置き換えている。送信は1秒待つ。',
  build: (code) => ({
    css: BASE_CSS + 'ul{margin:8px 0 0 20px;} form{display:flex;gap:8px;flex-wrap:wrap;}',
    code: `const __createElement = React.createElement;
React.createElement = (type, props, ...children) => {
  if (type !== 'form' || typeof (props && props.action) !== 'function') return __createElement(type, props, ...children);
  const { action, ...rest } = props;
  const onSubmit = (event) => { event.preventDefault(); const form = event.currentTarget; action(new FormData(form)); form.reset(); };
  return __createElement(type, { ...rest, onSubmit }, ...children);
};
function useActionState(action, initialState) {
  const [state, setState] = useState(initialState);
  const [pending, setPending] = useState(false);
  const run = async (formData) => {
    setPending(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setState(await action(state, formData));
    setPending(false);
  };
  return [state, run, pending];
}
${code}
function App() {
  return <CommentForm />;
}`,
  }),
};

export const categoryStage: ChallengeStage = {
  note: 'selectedCategoryは、ボタンで選んだ値に置き換えている。',
  build: (code) => ({
    css: BASE_CSS,
    // selectedCategoryの行だけを引数に替え、ボタンで選んだ値で絞り込みを動かす
    code: `function __select(selectedCategory) {
${code.replace(/^const selectedCategory\s*=.*$/m, '')}
return { total: products.length, filteredProducts };
}
function App() {
  const [category, setCategory] = useState('electronics');
  const { total, filteredProducts } = __select(category);
  return (
    <div>
      <div className="stage-row">{['all', 'electronics', 'furniture'].map((name) => (
        <button key={name} aria-pressed={category === name} onClick={() => setCategory(name)} style={category === name ? { borderColor: 'var(--text-accent)', color: 'var(--text-accent)' } : undefined}>{name}</button>
      ))}</div>
      <p style={{ margin: '12px 0 0', fontSize: 13 }}>{total}件のうち{filteredProducts.length}件</p>
      <ul className="stage-list">{filteredProducts.map((p) => <li key={p.id}><span>{p.name}</span><span>{p.price.toLocaleString()}円</span></li>)}</ul>
    </div>
  );
}`,
  }),
};

export const keyboardStage: ChallengeStage = {
  note: 'countのstateと、キーを受け取る枠を足している。',
  build: (code) => ({
    css: BASE_CSS + '.pad{border:2px dashed var(--border);border-radius:8px;padding:16px;text-align:center;} .pad:focus{outline:2px solid var(--text-accent);outline-offset:2px;}',
    code: `function App() {
  const [count, setCount] = useState(0);
  const [lastKey, setLastKey] = useState('');
${code}
  return (
    <div className="pad" tabIndex={0} role="group" aria-label="キーを受け取る枠" onKeyDown={(e) => { if (e.key.startsWith('Arrow')) e.preventDefault(); setLastKey(e.key); handleKeyDown(e); }}>
      <p style={{ fontSize: 32, fontWeight: 700 }} aria-live="polite">{count}</p>
      <button onClick={() => setCount((prev) => prev + 1)}>クリックで1増やす</button>
      <p className="stage-note" style={{ marginTop: 12 }}>この枠をクリックしてから、↑・↓・rを押す。</p>
      <p className="stage-note">最後に押したキー: {lastKey || 'まだ無い'}</p>
    </div>
  );
}`,
  }),
};

export const signupStage: ChallengeStage = {
  note: 'validate()を呼ぶ入力フォームを足している。',
  build: (code) => ({
    css: BASE_CSS + 'label{display:block;font-size:13px;margin-top:8px;} input{width:100%;} [role=alert]{color:var(--text-danger);font-size:12px;}',
    code: `${code}
function App() {
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState(null);
  const submit = (e) => { e.preventDefault(); setErrors(validate(values.name, values.email, values.password)); };
  const field = (key, label, type) => (
    <div>
      <label htmlFor={key}>{label}</label>
      <input id={key} type={type} value={values[key]} aria-invalid={Boolean(errors && errors[key])} onChange={(e) => setValues({ ...values, [key]: e.target.value })} />
      {errors && errors[key] && <p role="alert">{errors[key]}</p>}
    </div>
  );
  return (
    <form onSubmit={submit} noValidate>
      {field('name', 'お名前', 'text')}
      {field('email', 'メールアドレス', 'email')}
      {field('password', 'パスワード', 'password')}
      <button type="submit" style={{ marginTop: 12 }}>登録する</button>
      {errors && Object.keys(errors).length === 0 && <p role="status" style={{ marginTop: 8 }}>3つとも条件を満たした</p>}
    </form>
  );
}`,
  }),
};

export const todoStage: ChallengeStage = {
  note: '3つの関数を呼ぶ画面を足している。',
  build: (code) => ({
    css: BASE_CSS,
    code: `function App() {
${code}
  return (
    <div>
      <form className="stage-row" onSubmit={(e) => { e.preventDefault(); addTodo(); }}>
        <input aria-label="やること" value={input} onChange={(e) => setInput(e.target.value)} placeholder="やることを書く" />
        <button type="submit">追加</button>
      </form>
      {todos.length === 0 && <p className="stage-note" style={{ marginTop: 12 }}>追加すると、ここに並ぶ。</p>}
      <ul className="stage-list">{todos.map((todo) => (
        <li key={todo.id}>
          <label><input type="checkbox" checked={todo.done} onChange={() => toggleTodo(todo.id)} /> <span style={{ textDecoration: todo.done ? 'line-through' : 'none' }}>{todo.text}</span></label>
          <button onClick={() => deleteTodo(todo.id)}>削除</button>
        </li>
      ))}</ul>
    </div>
  );
}`,
  }),
};

export const toastStage: ChallengeStage = {
  note: 'toastReducerを使う画面を足している。',
  build: (code) => ({
    css: BASE_CSS + '.toast{display:flex;justify-content:space-between;align-items:center;gap:8px;border:1px solid var(--border);border-radius:8px;padding:8px 12px;margin-top:8px;}',
    code: `${code}
function App() {
  const [toasts, dispatch] = useReducer(toastReducer, []);
  const nextId = useRef(1);
  const kinds = { success: '成功', error: 'エラー', info: 'お知らせ' };
  const add = (type) => dispatch({ type: 'ADD', toast: { id: String(nextId.current++), message: kinds[type] + 'の通知', type, duration: null } });
  return (
    <div>
      <div className="stage-row">{Object.keys(kinds).map((type) => <button key={type} onClick={() => add(type)}>{kinds[type]}を出す</button>)}</div>
      <div role="status">{toasts.map((toast) => (
        <div key={toast.id} className="toast"><span>{toast.id}. {toast.message}</span><button onClick={() => dispatch({ type: 'REMOVE', id: toast.id })}>閉じる</button></div>
      ))}</div>
    </div>
  );
}`,
  }),
};

export const formFieldStage: ChallengeStage = {
  note: 'FormFieldを2つ並べる画面と、付いた属性の表示を足している。',
  build: (code) => ({
    css: BASE_CSS + 'input{width:100%;} label{font-size:13px;} [role=alert]{color:var(--text-danger);font-size:12px;} [aria-invalid=true]{border-color:var(--text-danger);}',
    code: `${code}
function App() {
  const [error, setError] = useState(true);
  const [attrs, setAttrs] = useState('');
  // 画面に出たinputの属性を、そのまま読んで見せる
  useEffect(() => {
    const input = document.getElementById('field-email');
    if (!input) return;
    const label = document.querySelector('label[for="field-email"]');
    setAttrs('labelとの対応: ' + (label ? 'あり' : 'なし') + ' ／ aria-invalid: ' + (input.getAttribute('aria-invalid') ?? 'なし') + ' ／ aria-describedby: ' + (input.getAttribute('aria-describedby') ?? 'なし'));
  }, [error]);
  return (
    <div>
      <FormField label="お名前" name="name" />
      <div style={{ height: 12 }} />
      <FormField label="メールアドレス" name="email" type="email" error={error ? '@を含む形で入力する' : undefined} />
      <button style={{ margin: '12px 0' }} onClick={() => setError(!error)}>{error ? 'エラーを消す' : 'エラーを出す'}</button>
      <p className="stage-note">メールアドレスの入力欄 ／ {attrs}</p>
    </div>
  );
}`,
  }),
};
