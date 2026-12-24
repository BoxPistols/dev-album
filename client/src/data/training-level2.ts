import type { ChallengeKeyword } from "@/lib/challenge-check";

export interface TrainingChallenge {
  id: string;
  title: string;
  description: string;
  difficulty: "easy" | "medium" | "hard";
  initialCode: string;
  answer: string;
  /** keywordsと同じ数を、同じ順に並べる */
  hints: string[];
  keywords: ChallengeKeyword[];
}

/** 開閉を反転する書き方。関数を渡すときの引数名は、よく使われる物を並べる */
const TOGGLE_OPEN = [
  "setOpen(!open)",
  "setOpen(open ? false : true)",
  ...["prev", "p", "v", "o", "s", "x", "open", "isOpen", "current", "state", "value"].flatMap(
    (name) => [`setOpen((${name}) => !${name})`, `setOpen(${name} => !${name})`],
  ),
];

/** 消すタグ以外を残す条件。続く文字まで見て、tagsと書き間違えた物と見分ける */
const OTHER_TAGS = ["t !== tag", "tag !== t", "t != tag", "tag != t"].flatMap(
  (condition) => [`${condition})`, `${condition};`, `${condition} }`],
);

export const level2Challenges: TrainingChallenge[] = [
  // ─── 1. アバター + ステータスバッジ (easy) ───
  {
    id: "l2-01",
    title: "アバター + ステータスバッジ",
    description:
      "丸いアバター画像の右下に、オンライン状態を示す小さな緑色のバッジを重ねて表示してください。",
    difficulty: "easy",
    initialCode: `function App() {
  return (
    <div style={{ padding: 40, display: 'flex', justifyContent: 'center' }}>
      <div style={{ position: '___', width: 64, height: 64 }}>{/* ← ここを埋める */}
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            background: 'var(--bg-muted)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-muted)',
            fontSize: 24,
          }}
        >
          A
        </div>
        <span
          style={{
            position: '___', // ← ここを埋める
            bottom: 2,
            right: 2,
            width: 14,
            height: 14,
            borderRadius: '50%',
            background: '#22c55e',
            border: '2px solid var(--bg)',
          }}
        />
      </div>
    </div>
  );
}`,
    answer: `function App() {
  return (
    <div style={{ padding: 40, display: 'flex', justifyContent: 'center' }}>
      <div style={{ position: 'relative', width: 64, height: 64 }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            background: 'var(--bg-muted)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-muted)',
            fontSize: 24,
          }}
        >
          A
        </div>
        <span
          style={{
            position: 'absolute',
            bottom: 2,
            right: 2,
            width: 14,
            height: 14,
            borderRadius: '50%',
            background: '#22c55e',
            border: '2px solid var(--bg)',
          }}
        />
      </div>
    </div>
  );
}`,
    hints: [
      "バッジを重ねる親の要素に、位置の基準になる値を入れます",
      "bottomとrightが親を基準に効くように、バッジを通常の並びから外します",
    ],
    keywords: ["position: 'relative', width: 64", "position: 'absolute'"],
  },

  // ─── 2. タブ切り替え (medium) ───
  {
    id: "l2-02",
    title: "タブ切り替え",
    description:
      "3 つのタブ（タブ1 / タブ2 / タブ3）を作り、クリックでアクティブ状態とコンテンツを切り替えてください。",
    difficulty: "medium",
    initialCode: `function App() {
  const [active, setActive] = React.useState(0);
  const tabs = ['タブ1', 'タブ2', 'タブ3'];
  const contents = [
    'タブ1のコンテンツです。ここに最初のセクションの情報を表示します。',
    'タブ2のコンテンツです。二番目のセクションの情報が入ります。',
    'タブ3のコンテンツです。三番目のセクションの情報が入ります。',
  ];

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', borderBottom: '2px solid var(--border)' }}>
        {tabs.map((tab, i) => (
          <button
            key={tab}
            onClick={() => ___} // ← ここを埋める
            style={{
              padding: '10px 24px',
              background: 'none',
              border: 'none',
              borderBottom: active === i ? '2px solid var(--text)' : '2px solid transparent',
              color: active === i ? 'var(--text)' : 'var(--text-muted)',
              fontWeight: active === i ? 700 : 400,
              cursor: 'pointer',
              marginBottom: -2,
              fontSize: 14,
            }}
          >
            {tab}
          </button>
        ))}
      </div>
      <div style={{ padding: 20, color: 'var(--text)', lineHeight: 1.6 }}>
        {___} {/* ← ここを埋める */}
      </div>
    </div>
  );
}`,
    answer: `function App() {
  const [active, setActive] = React.useState(0);
  const tabs = ['タブ1', 'タブ2', 'タブ3'];
  const contents = [
    'タブ1のコンテンツです。ここに最初のセクションの情報を表示します。',
    'タブ2のコンテンツです。二番目のセクションの情報が入ります。',
    'タブ3のコンテンツです。三番目のセクションの情報が入ります。',
  ];

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', borderBottom: '2px solid var(--border)' }}>
        {tabs.map((tab, i) => (
          <button
            key={tab}
            onClick={() => setActive(i)}
            style={{
              padding: '10px 24px',
              background: 'none',
              border: 'none',
              borderBottom: active === i ? '2px solid var(--text)' : '2px solid transparent',
              color: active === i ? 'var(--text)' : 'var(--text-muted)',
              fontWeight: active === i ? 700 : 400,
              cursor: 'pointer',
              marginBottom: -2,
              fontSize: 14,
            }}
          >
            {tab}
          </button>
        ))}
      </div>
      <div style={{ padding: 20, color: 'var(--text)', lineHeight: 1.6 }}>
        {contents[active]}
      </div>
    </div>
  );
}`,
    hints: [
      "押されたタブの番号iで、activeを更新します",
      "contentsは配列です。選ばれているタブの番号で、1つだけ取り出します",
    ],
    keywords: [
      ["=> setActive(i)", "=> { setActive(i)"],
      ["{contents[active]", "{contents.at(active)"],
    ],
  },

  // ─── 3. ドロップダウンメニュー (medium) ───
  {
    id: "l2-03",
    title: "ドロップダウンメニュー",
    description:
      "ボタンをクリックすると下にメニューリストが表示・非表示されるドロップダウンを作ってください。",
    difficulty: "medium",
    initialCode: `function App() {
  const [open, setOpen] = React.useState(false);
  const items = ['プロフィール', '設定', 'ログアウト'];

  return (
    <div style={{ padding: 40 }}>
      <div style={{ position: 'relative', display: 'inline-block' }}>
        <button
          onClick={() => ___} // ← ここを埋める
          style={{
            padding: '8px 20px',
            background: 'var(--bg-accent)',
            color: 'var(--text)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 14,
          }}
        >
          メニュー {open ? '▲' : '▼'}
        </button>
        {___ && ( // ← ここを埋める
          <ul
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              marginTop: 4,
              padding: '4px 0',
              listStyle: 'none',
              background: 'var(--bg)',
              border: '1px solid var(--border)',
              borderRadius: 6,
              minWidth: 160,
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              zIndex: 10,
            }}
          >
            {items.map((item) => (
              <li
                key={item}
                style={{
                  padding: '8px 16px',
                  cursor: 'pointer',
                  color: 'var(--text)',
                  fontSize: 14,
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-muted)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                {item}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}`,
    answer: `function App() {
  const [open, setOpen] = React.useState(false);
  const items = ['プロフィール', '設定', 'ログアウト'];

  return (
    <div style={{ padding: 40 }}>
      <div style={{ position: 'relative', display: 'inline-block' }}>
        <button
          onClick={() => setOpen(!open)}
          style={{
            padding: '8px 20px',
            background: 'var(--bg-accent)',
            color: 'var(--text)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 14,
          }}
        >
          メニュー {open ? '▲' : '▼'}
        </button>
        {open && (
          <ul
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              marginTop: 4,
              padding: '4px 0',
              listStyle: 'none',
              background: 'var(--bg)',
              border: '1px solid var(--border)',
              borderRadius: 6,
              minWidth: 160,
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              zIndex: 10,
            }}
          >
            {items.map((item) => (
              <li
                key={item}
                style={{
                  padding: '8px 16px',
                  cursor: 'pointer',
                  color: 'var(--text)',
                  fontSize: 14,
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-muted)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                {item}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}`,
    hints: [
      "押すたびに、いまのopenと反対の値を入れます",
      "メニューが開いているときだけ、&&の右側のリストを表示します",
    ],
    keywords: [
      TOGGLE_OPEN.flatMap((toggle) => [`=> ${toggle}`, `=> { ${toggle}`]),
      ["{open &&", "{open === true &&"],
    ],
  },

  // ─── 4. パンくずリスト (easy) ───
  {
    id: "l2-04",
    title: "パンくずリスト",
    description:
      "「ホーム > カテゴリ > 商品名」のようなパンくずリストを作ってください。最後の項目は現在地なのでそのまま表示し、その前の項目は、カーソルの形と下線でリンクだと分かるようにします。",
    difficulty: "easy",
    initialCode: `function App() {
  const crumbs = ['ホーム', 'カテゴリ', '商品名'];

  return (
    <div style={{ padding: 24 }}>
      <nav
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 14,
        }}
      >
        {crumbs.map((crumb, i) => (
          <React.Fragment key={crumb}>
            {i > 0 && (
              <span style={{ color: 'var(--text-muted)' }}>&gt;</span>
            )}
            <span
              style={{
                color: i < crumbs.length - 1 ? 'var(--text-muted)' : 'var(--text)',
                fontWeight: i === crumbs.length - 1 ? 600 : 400,
                cursor: i < crumbs.length - 1 ? '___' : 'default', // ← ここを埋める
                textDecoration: i < crumbs.length - 1 ? '___' : 'none', // ← ここを埋める
              }}
            >
              {crumb}
            </span>
          </React.Fragment>
        ))}
      </nav>
    </div>
  );
}`,
    answer: `function App() {
  const crumbs = ['ホーム', 'カテゴリ', '商品名'];

  return (
    <div style={{ padding: 24 }}>
      <nav
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 14,
        }}
      >
        {crumbs.map((crumb, i) => (
          <React.Fragment key={crumb}>
            {i > 0 && (
              <span style={{ color: 'var(--text-muted)' }}>&gt;</span>
            )}
            <span
              style={{
                color: i < crumbs.length - 1 ? 'var(--text-muted)' : 'var(--text)',
                fontWeight: i === crumbs.length - 1 ? 600 : 400,
                cursor: i < crumbs.length - 1 ? 'pointer' : 'default',
                textDecoration: i < crumbs.length - 1 ? 'underline' : 'none',
              }}
            >
              {crumb}
            </span>
          </React.Fragment>
        ))}
      </nav>
    </div>
  );
}`,
    hints: [
      "リンクは、マウスを重ねるとカーソルが指の形に変わります",
      "リンクだと分かるように、文字の下に線を引きます",
    ],
    keywords: ["? 'pointer' : 'default'", "? 'underline' : 'none'"],
  },

  // ─── 5. 価格テーブル (hard) ───
  {
    id: "l2-05",
    title: "価格テーブル",
    description:
      "Free / Pro / Enterpriseの3つの価格カードを横並びで表示してください。カードの中身は縦に並べ、中央のProカードは1.05倍に拡大して強調します。",
    difficulty: "hard",
    initialCode: `function App() {
  const plans = [
    { name: 'Free', price: '¥0', features: ['1プロジェクト', '1GBストレージ', 'メールサポート'] },
    { name: 'Pro', price: '¥1,980', features: ['10プロジェクト', '50GBストレージ', '優先サポート', 'API連携'], highlighted: true },
    { name: 'Enterprise', price: '¥9,800', features: ['無制限', '1TBストレージ', '24/7サポート', 'API連携', 'SSO'] },
  ];

  return (
    <div
      style={{
        padding: 24,
        display: '___', // ← ここを埋める
        gap: 20,
        alignItems: 'flex-start',
        justifyContent: 'center',
        flexWrap: 'wrap',
      }}
    >
      {plans.map((plan) => (
        <div
          key={plan.name}
          style={{
            border: plan.highlighted ? '2px solid #3b82f6' : '1px solid var(--border)',
            borderRadius: 12,
            padding: 28,
            width: 220,
            background: plan.highlighted ? 'var(--bg-accent)' : 'var(--bg)',
            transform: plan.highlighted ? '___' : 'none', // ← ここを埋める
            boxShadow: plan.highlighted ? '0 8px 24px rgba(59,130,246,0.18)' : 'none',
            display: 'flex',
            flexDirection: '___', // ← ここを埋める
            alignItems: 'center',
          }}
        >
          {plan.highlighted && (
            <span
              style={{
                background: '#3b82f6',
                color: '#fff',
                fontSize: 11,
                fontWeight: 700,
                padding: '2px 10px',
                borderRadius: 9999,
                marginBottom: 8,
              }}
            >
              おすすめ
            </span>
          )}
          <h3
            style={{
              margin: '0 0 4px',
              fontSize: 20,
              color: 'var(--text)',
            }}
          >
            {plan.name}
          </h3>
          <p
            style={{
              fontSize: 28,
              fontWeight: 700,
              margin: '8px 0 4px',
              color: 'var(--text)',
            }}
          >
            {plan.price}
            <span style={{ fontSize: 14, fontWeight: 400, color: 'var(--text-muted)' }}>/月</span>
          </p>
          <ul
            style={{
              listStyle: 'none',
              padding: 0,
              margin: '16px 0',
              width: '100%',
            }}
          >
            {plan.features.map((f) => (
              <li
                key={f}
                style={{
                  padding: '6px 0',
                  fontSize: 13,
                  color: 'var(--text-muted)',
                  borderBottom: '1px solid var(--border)',
                  textAlign: 'center',
                }}
              >
                {f}
              </li>
            ))}
          </ul>
          <button
            style={{
              marginTop: 'auto',
              padding: '10px 28px',
              border: plan.highlighted ? 'none' : '1px solid var(--border)',
              borderRadius: 6,
              background: plan.highlighted ? '#3b82f6' : 'var(--bg)',
              color: plan.highlighted ? '#fff' : 'var(--text)',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: 14,
              width: '100%',
            }}
          >
            {plan.highlighted ? '今すぐ始める' : '選択する'}
          </button>
        </div>
      ))}
    </div>
  );
}`,
    answer: `function App() {
  const plans = [
    { name: 'Free', price: '¥0', features: ['1プロジェクト', '1GBストレージ', 'メールサポート'] },
    { name: 'Pro', price: '¥1,980', features: ['10プロジェクト', '50GBストレージ', '優先サポート', 'API連携'], highlighted: true },
    { name: 'Enterprise', price: '¥9,800', features: ['無制限', '1TBストレージ', '24/7サポート', 'API連携', 'SSO'] },
  ];

  return (
    <div
      style={{
        padding: 24,
        display: 'flex',
        gap: 20,
        alignItems: 'flex-start',
        justifyContent: 'center',
        flexWrap: 'wrap',
      }}
    >
      {plans.map((plan) => (
        <div
          key={plan.name}
          style={{
            border: plan.highlighted ? '2px solid #3b82f6' : '1px solid var(--border)',
            borderRadius: 12,
            padding: 28,
            width: 220,
            background: plan.highlighted ? 'var(--bg-accent)' : 'var(--bg)',
            transform: plan.highlighted ? 'scale(1.05)' : 'none',
            boxShadow: plan.highlighted ? '0 8px 24px rgba(59,130,246,0.18)' : 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          {plan.highlighted && (
            <span
              style={{
                background: '#3b82f6',
                color: '#fff',
                fontSize: 11,
                fontWeight: 700,
                padding: '2px 10px',
                borderRadius: 9999,
                marginBottom: 8,
              }}
            >
              おすすめ
            </span>
          )}
          <h3
            style={{
              margin: '0 0 4px',
              fontSize: 20,
              color: 'var(--text)',
            }}
          >
            {plan.name}
          </h3>
          <p
            style={{
              fontSize: 28,
              fontWeight: 700,
              margin: '8px 0 4px',
              color: 'var(--text)',
            }}
          >
            {plan.price}
            <span style={{ fontSize: 14, fontWeight: 400, color: 'var(--text-muted)' }}>/月</span>
          </p>
          <ul
            style={{
              listStyle: 'none',
              padding: 0,
              margin: '16px 0',
              width: '100%',
            }}
          >
            {plan.features.map((f) => (
              <li
                key={f}
                style={{
                  padding: '6px 0',
                  fontSize: 13,
                  color: 'var(--text-muted)',
                  borderBottom: '1px solid var(--border)',
                  textAlign: 'center',
                }}
              >
                {f}
              </li>
            ))}
          </ul>
          <button
            style={{
              marginTop: 'auto',
              padding: '10px 28px',
              border: plan.highlighted ? 'none' : '1px solid var(--border)',
              borderRadius: 6,
              background: plan.highlighted ? '#3b82f6' : 'var(--bg)',
              color: plan.highlighted ? '#fff' : 'var(--text)',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: 14,
              width: '100%',
            }}
          >
            {plan.highlighted ? '今すぐ始める' : '選択する'}
          </button>
        </div>
      ))}
    </div>
  );
}`,
    hints: [
      "3つのカードの親を、子要素を横に並べる表示の方法にします",
      "大きさを変えるtransformの関数に、問題文の倍率を入れます",
      "カードの中の名前・価格・機能の一覧を、縦に並べます",
    ],
    keywords: [
      "display: 'flex'",
      [
        "? 'scale(1.05)' : 'none'",
        "? 'scale(1.05, 1.05)' : 'none'",
        "? 'scale(105%)' : 'none'",
      ],
      "flexDirection: 'column'",
    ],
  },

  // ─── 6. ツールチップ (medium) ───
  {
    id: "l2-06",
    title: "ツールチップ",
    description:
      "テキストにマウスを重ねると、上側に小さなツールチップが表示されるコンポーネントを作ってください。",
    difficulty: "medium",
    initialCode: `function App() {
  const [show, setShow] = React.useState(false);

  return (
    <div style={{ padding: 80, display: 'flex', justifyContent: 'center' }}>
      <span
        style={{ position: 'relative', display: 'inline-block' }}
        onMouseEnter={() => ___} // ← ここを埋める
        onMouseLeave={() => ___} // ← ここを埋める
      >
        <span
          style={{
            borderBottom: '1px dashed var(--text-muted)',
            cursor: 'help',
            color: 'var(--text)',
          }}
        >
          ここにカーソルを合わせてください
        </span>
        {show && (
          <span
            style={{
              position: 'absolute',
              bottom: '100%',
              left: '50%',
              transform: 'translateX(-50%)',
              marginBottom: 8,
              padding: '6px 12px',
              background: '#1e293b',
              color: '#f1f5f9',
              fontSize: 12,
              borderRadius: 4,
              whiteSpace: 'nowrap',
              zIndex: 10,
              pointerEvents: 'none',
            }}
          >
            補足情報をここに表示します
            <span
              style={{
                position: 'absolute',
                top: '100%',
                left: '50%',
                transform: 'translateX(-50%)',
                borderWidth: 5,
                borderStyle: 'solid',
                borderColor: '#1e293b transparent transparent transparent',
              }}
            />
          </span>
        )}
      </span>
    </div>
  );
}`,
    answer: `function App() {
  const [show, setShow] = React.useState(false);

  return (
    <div style={{ padding: 80, display: 'flex', justifyContent: 'center' }}>
      <span
        style={{ position: 'relative', display: 'inline-block' }}
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
      >
        <span
          style={{
            borderBottom: '1px dashed var(--text-muted)',
            cursor: 'help',
            color: 'var(--text)',
          }}
        >
          ここにカーソルを合わせてください
        </span>
        {show && (
          <span
            style={{
              position: 'absolute',
              bottom: '100%',
              left: '50%',
              transform: 'translateX(-50%)',
              marginBottom: 8,
              padding: '6px 12px',
              background: '#1e293b',
              color: '#f1f5f9',
              fontSize: 12,
              borderRadius: 4,
              whiteSpace: 'nowrap',
              zIndex: 10,
              pointerEvents: 'none',
            }}
          >
            補足情報をここに表示します
            <span
              style={{
                position: 'absolute',
                top: '100%',
                left: '50%',
                transform: 'translateX(-50%)',
                borderWidth: 5,
                borderStyle: 'solid',
                borderColor: '#1e293b transparent transparent transparent',
              }}
            />
          </span>
        )}
      </span>
    </div>
  );
}`,
    hints: [
      "マウスが乗ったときに、showを表示する側の値にします",
      "マウスが離れたときに、showを最初の値に戻します",
    ],
    keywords: [
      ["onMouseEnter={() => setShow(true)", "onMouseEnter={() => { setShow(true)"],
      ["onMouseLeave={() => setShow(false)", "onMouseLeave={() => { setShow(false)"],
    ],
  },

  // ─── 7. 通知バッジ付きアイコン (easy) ───
  {
    id: "l2-07",
    title: "通知バッジ付きアイコン",
    description:
      "ベルアイコンの右上に、未読件数を示す赤い丸バッジを重ねて表示してください。",
    difficulty: "easy",
    initialCode: `function App() {
  const count = 3;

  return (
    <div style={{ padding: 40, display: 'flex', justifyContent: 'center' }}>
      <div style={{ position: '___', display: 'inline-block', fontSize: 32 }}>{/* ← ここを埋める */}
        <span role="img" aria-label="bell">🔔</span>
        {count > 0 && (
          <span
            style={{
              position: '___', // ← ここを埋める
              top: -4,
              right: -8,
              minWidth: 20,
              height: 20,
              background: '#ef4444',
              color: '#fff',
              fontSize: 11,
              fontWeight: 700,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid var(--bg)',
              padding: '0 4px',
            }}
          >
            {count}
          </span>
        )}
      </div>
    </div>
  );
}`,
    answer: `function App() {
  const count = 3;

  return (
    <div style={{ padding: 40, display: 'flex', justifyContent: 'center' }}>
      <div style={{ position: 'relative', display: 'inline-block', fontSize: 32 }}>
        <span role="img" aria-label="bell">🔔</span>
        {count > 0 && (
          <span
            style={{
              position: 'absolute',
              top: -4,
              right: -8,
              minWidth: 20,
              height: 20,
              background: '#ef4444',
              color: '#fff',
              fontSize: 11,
              fontWeight: 700,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid var(--bg)',
              padding: '0 4px',
            }}
          >
            {count}
          </span>
        )}
      </div>
    </div>
  );
}`,
    hints: [
      "バッジを重ねる親の要素に、位置の基準になる値を入れます",
      "topとrightが親を基準に効くように、バッジを通常の並びから外します",
    ],
    keywords: ["position: 'relative', display: 'inline-block'", "position: 'absolute'"],
  },

  // ─── 8. プログレスバー (easy) ───
  {
    id: "l2-08",
    title: "プログレスバー",
    description:
      "65%の進捗を示す水平プログレスバーをラベル付きで作ってください。バーの幅は、変数percentの値から決めます。",
    difficulty: "easy",
    initialCode: `function App() {
  const percent = 65;

  return (
    <div style={{ padding: 40, maxWidth: 400, margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: 8,
          fontSize: 14,
          color: 'var(--text)',
        }}
      >
        <span>進捗</span>
        <span style={{ fontWeight: 600 }}>{percent}%</span>
      </div>
      <div
        style={{
          height: 20,
          background: 'var(--bg-muted)',
          borderRadius: 10,
          overflow: '___', // ← ここを埋める
        }}
      >
        <div
          style={{
            width: ___, // ← ここを埋める
            height: '100%',
            background: 'linear-gradient(90deg, #3b82f6, #6366f1)',
            borderRadius: 10,
            transition: 'width 0.3s ease',
          }}
        />
      </div>
    </div>
  );
}`,
    answer: `function App() {
  const percent = 65;

  return (
    <div style={{ padding: 40, maxWidth: 400, margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: 8,
          fontSize: 14,
          color: 'var(--text)',
        }}
      >
        <span>進捗</span>
        <span style={{ fontWeight: 600 }}>{percent}%</span>
      </div>
      <div
        style={{
          height: 20,
          background: 'var(--bg-muted)',
          borderRadius: 10,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: percent + '%',
            height: '100%',
            background: 'linear-gradient(90deg, #3b82f6, #6366f1)',
            borderRadius: 10,
            transition: 'width 0.3s ease',
          }}
        />
      </div>
    </div>
  );
}`,
    hints: [
      "角を丸めた枠から、中のバーがはみ出して見えないようにします",
      "widthには、percentの値に単位を付けた文字列を渡します",
    ],
    keywords: [
      ["overflow: 'hidden'", "overflow: 'clip'"],
      [
        "width: percent + '%'",
        "width: `${percent}%`",
        "width: String(percent) + '%'",
        "width: percent.toString() + '%'",
      ],
    ],
  },

  // ─── 9. タグ入力フィールド (hard) ───
  {
    id: "l2-09",
    title: "タグ入力フィールド",
    description:
      "テキストを入力して Enter を押すとタグが追加され、X ボタンでタグを削除できるコンポーネントを作ってください。",
    difficulty: "hard",
    initialCode: `function App() {
  const [tags, setTags] = React.useState(['React', 'TypeScript']);
  const [input, setInput] = React.useState('');

  const addTag = (e) => {
    if (e.key === '___' && input.trim() !== '') { // ← ここを埋める
      e.preventDefault();
      if (!tags.includes(input.trim())) {
        setTags([...tags, input.trim()]);
      }
      setInput('');
    }
  };

  const removeTag = (tag) => {
    setTags(tags.filter((t) => ___)); // ← ここを埋める
  };

  return (
    <div style={{ padding: 40, maxWidth: 400, margin: '0 auto' }}>
      <div
        style={{
          border: '1px solid var(--border)',
          borderRadius: 6,
          padding: 8,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 6,
          alignItems: 'center',
          background: 'var(--bg)',
        }}
      >
        {tags.map((tag) => (
          <span
            key={tag}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              background: 'var(--bg-accent)',
              color: 'var(--text)',
              padding: '4px 10px',
              borderRadius: 9999,
              fontSize: 13,
            }}
          >
            {tag}
            <span
              onClick={() => removeTag(tag)}
              style={{
                cursor: 'pointer',
                marginLeft: 2,
                fontWeight: 700,
                fontSize: 14,
                lineHeight: 1,
                color: 'var(--text-muted)',
              }}
            >
              ×
            </span>
          </span>
        ))}
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={addTag}
          placeholder="タグを入力して Enter"
          style={{
            border: 'none',
            outline: 'none',
            flex: 1,
            minWidth: 120,
            padding: 4,
            background: 'transparent',
            color: 'var(--text)',
            fontSize: 14,
          }}
        />
      </div>
    </div>
  );
}`,
    answer: `function App() {
  const [tags, setTags] = React.useState(['React', 'TypeScript']);
  const [input, setInput] = React.useState('');

  const addTag = (e) => {
    if (e.key === 'Enter' && input.trim() !== '') {
      e.preventDefault();
      if (!tags.includes(input.trim())) {
        setTags([...tags, input.trim()]);
      }
      setInput('');
    }
  };

  const removeTag = (tag) => {
    setTags(tags.filter((t) => t !== tag));
  };

  return (
    <div style={{ padding: 40, maxWidth: 400, margin: '0 auto' }}>
      <div
        style={{
          border: '1px solid var(--border)',
          borderRadius: 6,
          padding: 8,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 6,
          alignItems: 'center',
          background: 'var(--bg)',
        }}
      >
        {tags.map((tag) => (
          <span
            key={tag}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              background: 'var(--bg-accent)',
              color: 'var(--text)',
              padding: '4px 10px',
              borderRadius: 9999,
              fontSize: 13,
            }}
          >
            {tag}
            <span
              onClick={() => removeTag(tag)}
              style={{
                cursor: 'pointer',
                marginLeft: 2,
                fontWeight: 700,
                fontSize: 14,
                lineHeight: 1,
                color: 'var(--text-muted)',
              }}
            >
              ×
            </span>
          </span>
        ))}
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={addTag}
          placeholder="タグを入力して Enter"
          style={{
            border: 'none',
            outline: 'none',
            flex: 1,
            minWidth: 120,
            padding: 4,
            background: 'transparent',
            color: 'var(--text)',
            fontSize: 14,
          }}
        />
      </div>
    </div>
  );
}`,
    hints: [
      "e.keyには、押したキーの名前が入ります。先頭が大文字の文字列です",
      "filterは、条件に合うものを残します。消したいタグではないものを残す条件にします",
    ],
    keywords: ["e.key === 'Enter'", [...OTHER_TAGS, "!(t === tag)"]],
  },

  // ─── 10. 評価スター (medium) ───
  {
    id: "l2-10",
    title: "評価スター",
    description:
      "5つの星をクリックすると、クリックした位置まで黄色く塗りつぶされる評価コンポーネントを作ってください。マウスを重ねている間は、重ねた位置まで塗りつぶして見せます。",
    difficulty: "medium",
    initialCode: `function App() {
  const [rating, setRating] = React.useState(0);
  const [hover, setHover] = React.useState(0);

  return (
    <div style={{ padding: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <div style={{ display: 'flex', gap: 4, fontSize: 32 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            onClick={() => setRating(n)}
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            style={{
              cursor: 'pointer',
              color: n <= (hover || rating) ? '#facc15' : 'var(--text-muted)',
              transition: 'color 0.15s ease',
              userSelect: 'none',
            }}
          >
            {___} {/* ← ここを埋める: 塗りつぶし★か白抜き☆を条件で切り替え */}
          </span>
        ))}
      </div>
      <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>
        {rating > 0 ? rating + ' / 5' : '評価してください'}
      </span>
    </div>
  );
}`,
    answer: `function App() {
  const [rating, setRating] = React.useState(0);
  const [hover, setHover] = React.useState(0);

  return (
    <div style={{ padding: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <div style={{ display: 'flex', gap: 4, fontSize: 32 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            onClick={() => setRating(n)}
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            style={{
              cursor: 'pointer',
              color: n <= (hover || rating) ? '#facc15' : 'var(--text-muted)',
              transition: 'color 0.15s ease',
              userSelect: 'none',
            }}
          >
            {n <= (hover || rating) ? '★' : '☆'}
          </span>
        ))}
      </div>
      <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>
        {rating > 0 ? rating + ' / 5' : '評価してください'}
      </span>
    </div>
  );
}`,
    hints: [
      "colorを決めている行と同じ条件で、★と☆を切り替えます",
    ],
    keywords: [
      [
        "{n <= (hover || rating) ? '★' : '☆'",
        "{(n <= (hover || rating)) ? '★' : '☆'",
        "{(hover || rating) >= n ? '★' : '☆'",
        "{((hover || rating) >= n) ? '★' : '☆'",
        "{n > (hover || rating) ? '☆' : '★'",
        "{(n > (hover || rating)) ? '☆' : '★'",
        "{(hover || rating) < n ? '☆' : '★'",
        "{((hover || rating) < n) ? '☆' : '★'",
      ],
    ],
  },
];
