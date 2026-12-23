# すぐ使える部品

海・空・雲・波・船の描画は、動くものがそろっています。海の場面を作るときは、式から書き直さず、ここから始めます。
室内・夜・商品のように、太陽を使わない場面は、照明の一覧から組む`starters/`があります。選び方は`apply.md`にあります。
素のThree.js（r160のグローバル版`THREE`）のスクリプトで、上から順につなぐと1本のコードとして動きます。外部の画像は使いません。

## 置き場所

`$PARTS`を次のどちらかにします。

- dev-albumの中：`client/src/features/threejs`
- 持ち出したスキル：`$SKILL/assets/parts`（`scripts/pack.cjs`で同梱する）

どちらにも無いときは、公開されている`BoxPistols/dev-album`の同じパスから、使う部品だけを写します。

## 一覧（つなぐ順）

| 部品（`sea/`） | 中身 | 使う名前 |
|---|---|---|
| `stage.js` | HDRの描画先、にじみ、自動露出、画面の色への変換、視点の操作、止める処理、解像度の自動調整 | `scene` `camera` `renderer` `view` `setView()` `onFrame` `onScreen` `listen()` `makePass()` `drawPass()` `hdrTarget()` `LIGHT` |
| `sky.js` | 大気の散乱から計算した空、太陽の色 | `setSun(高さ, 方位)` `setHaze()` `sunColorAt()` `airUniforms` |
| `clouds.js` | 3Dのノイズの雲と、空の画像。背景・映り込み・環境光が同じ画像を使う | `pano` `updateBackdrop()` `cloudUniforms` `SUN_POWER` |
| `waves.js` | 風から決めた波を、逆FFTで足し合わせた高さ・傾き・泡の画像 | `waveUniforms` `buildSpectrum()` |
| `water.js` | 海面の形と光、天候の切り替え | `makeWater(差し込み口, uniform, 広さ)` `setWeather()` `updateSea()` `seaUniforms` |
| `tools.js` | 物を作る道具（なめらかな面・その場で描いた模様・塗装）。空や海が無い場面でも使える | `surface()` `addTo()` `glossy()` `matte()` `canvasTexture()` |
| `model.js` | 日差しと影、空の映り込み | `sunLamp` `shadowReach()` `aimSun()` `updateEnvironment()` |
| `boat.js` | 船、波に合わせて浮く動き、水面への映り込み、航跡 | `boat` `motion` `updateBoat()` `drawMirror()` `BOAT_GLSL` `boatUniforms` |

海のほかに、次の部品もあります。どれも同じ`$PARTS`の下にあります。

| フォルダ | 中身 | 土台 |
|---|---|---|
| `sea/deep.js`・`reef.js` | 水中の光（揺らぎ・光の筋・水面の裏側）と、海底・岩礁・海藻 | `sea/stage.js`から`water.js`までの後につなぐ |
| `flight/` | 広い陸の景色（山・海岸・森）、飛行機、速さと力の計算 | `sea/`の空と波の後につなぐ |
| `harbor/` | 港と海底の模型、模型の水、撮影台 | 持ち出したスキルでは`stage.js`。dev-albumの中では`features/threejs/stage.ts`の`STAGE`（短いデモの土台） |
| `lighthouse/` | 灯台と浮きの模型、撮影台 | 同上 |
| `island/`・`buoys/`・`house/` | React Three Fiberの場面。島と海、浮き、家の模型 | `R3fDemo.tsx` |

模型の部品は、次の順でつなぎます。前の部品で作った値を、後ろの部品が使います。最後の`demos/*.js`を、自分の組み立てに差し替えます。

```bash
L=$PARTS/lighthouse; H=$PARTS/harbor
node $SKILL/scripts/shoot.cjs out/table.png   $PARTS/stage.js $L/{studio,layers,maps,kit}.js $L/demos/finishes.js        # 撮影台に物を並べる
node $SKILL/scripts/shoot.cjs out/tower.png   $PARTS/stage.js $L/{studio,layers,maps,kit,model}.js $L/demos/family.js    # 灯台の模型
node $SKILL/scripts/shoot.cjs out/harbor.png  $PARTS/stage.js $H/{studio,data,terrain,colors,land,water}.js $H/demos/overview.js
```

dev-albumの中には`stage.js`が無いので、`node $SKILL/scripts/pack.cjs <一時フォルダ>`で作った`assets/parts`を`$PARTS`にします。

`island/`の空と波は、`sea/`のシェーダーを写した物で、npmの新しいthree.jsで動きます。R3Fで海の場面を作るなら、ここから始めるのが早道です。

単位はm、上が+yです。太陽の方位は、0度で+x、90度で+zの向きにあります。
全部を使わなくても動きます。空だけなら`stage`・`sky`・`clouds`、海だけなら`water`まで、自分の物を置くなら`model`までをつなぎます。

## 天候の値

`setWeather({ … })`に、変えたい物だけを渡します。

| 値 | 意味 | 使う範囲 |
|---|---|---|
| `sun` | 太陽の高さ（度） | -2〜80。3〜12が夕方 |
| `azimuth` | 太陽の方位（度） | 0〜360 |
| `cover` | 雲の量。空を覆う割合とは一致しない（0.3で約12％、0.5で約38％、0.7で約68％、0.9で約89％） | 0〜1 |
| `haze` | もや | 0.3〜6。大きいほど、遠くが白くかすむ |
| `wind` | 風速（m/s） | 2〜20 |
| `fetch` | 風が吹き渡る距離（km） | 10〜400。短いほど、波が細かく急になる |
| `swell` | うねりの高さ（m） | 0〜4 |

## 組み立て

最後につなぐコードで、値の受け取り・物・毎フレームの順番を書きます。次は、`model.js`までの後につなぐと動く例です。

```js
const params = { sun: 8, wind: 7, cover: 0.35 };                  // 外から変えられる値と、その初期値
listen(params, (p) => {
  setWeather({ ...p, azimuth: 20, fetch: 40, swell: 0.6 });
  sunLamp.color.copy(seaUniforms.uSunColor.value).multiplyScalar(1 / SUN_POWER);
});
const rock = addTo(scene, new THREE.IcosahedronGeometry(3, 5).scale(1.3, 0.8, 1), matte(0x4a4640, 0.9));
shadowReach(10);                                                  // 影を落とす範囲（中心からの距離、m）
// 海面への差し込み口。6つとも書く。使わない物は、何も足さない中身にする
makeWater(`
  uniform vec3 uRock;                                             // 岩の位置（x, z）と半径
  float extraFoam(vec2 p) { return 0.7 * (1.0 - smoothstep(0.0, 1.8, length(p - uRock.xy) - uRock.z)); }
  vec4 extraReflection(vec3 p, vec3 r, float rough) { return vec4(0.0); }
  float extraShadow(vec3 p) { return 1.0; }
  vec2 extraSlope(vec2 p) { return vec2(0.0); }
  bool extraHole(vec3 p) { return false; }
  vec3 extraBody(vec3 p, vec3 body, vec3 light) { return body; }
`, { uRock: { value: new THREE.Vector3(0, 0, 3.4) } });
setView({ r: 24, theta: 3.6, phi: 1.42 });
view.target.set(0, 2, 0);

onFrame.push((t, dt, real) => {
  updateSea(t, dt);                                               // 空と波を進める
  if (skyChanged) { updateEnvironment(); skyChanged = false; }    // 空が変わったら、物に映り込む環境も作り直す
  aimSun(rock.position);
  renderer.shadowMap.needsUpdate = true;
  placeCamera(real);
  updateBackdrop();                                               // カメラを動かした後に呼ぶ
});
```

| 差し込み口 | 返す物 | 使い方の見本 |
|---|---|---|
| `extraFoam(p)` | 泡の濃さ（0〜1） | 船べり、航跡、波打ち際 |
| `extraReflection(p, r, rough)` | 映り込む物の色と、不透明度 | `boat.js`の「水面への映り込み」 |
| `extraShadow(p)` | 日差しが届く割合（0〜1） | `boat.js`の影 |
| `extraSlope(p)` | 足す傾き | 船の作る波 |
| `extraHole(p)` | 水面を描かない所なら`true` | 船体の内側 |
| `extraBody(p, body, light)` | 水の中の色 | 浅い所の底の色 |

物を浮かべるときは、`boat.js`の「浮かべる」の節を手本に、高さを調べる点（`PROBES`）を自分の物の大きさに替えます。
自分の物の質は、部品だけでは上がりません。形と材質は`objects.md`、岩や地形は`land.md`に進んでください。

## 撮って確かめる

```bash
P=$PARTS/sea
node $SKILL/scripts/shoot.cjs out/mine.png --w 1280 --h 640 --opt '{"sun":4}' $P/{stage,sky,clouds,waves,water,tools,model}.js mine.js
```

## ReactやNext.jsへ持っていく

部品はr160の書き方で、ページ全体に描きます。`join.cjs`は、これを今のthree.jsのESモジュール1つに変えます。
置き場所の要素の大きさに合わせて描き、片付けの処理と、TypeScriptの型（`sea.d.ts`）も付きます。

```bash
node $SKILL/scripts/join.cjs src/scenes/sea.js $P/{stage,sky,clouds,waves,water,tools,model}.js mine.js
```

```tsx
"use client";
import { useEffect, useRef } from "react";
import { type MountedScene, mount } from "./scenes/sea";

export function Sea({ sun, wind }: { sun: number; wind: number }) {
  const box = useRef<HTMLDivElement>(null);
  const scene = useRef<MountedScene | null>(null);
  useEffect(() => {
    if (!box.current) return;
    const view = mount(box.current);   // WebGLが使えないときは例外になる。実際の画面では、try/catchで受けて理由を出す
    scene.current = view;
    return () => view.dispose();
  }, []);
  useEffect(() => { scene.current?.set({ sun, wind }); }, [sun, wind]);
  return <div ref={box} style={{ height: 480 }} />;
}
```

three 0.187とReact 19（Strict Mode）で、値の変更・取り外し・付け直しまで動くことを確かめてあります。
`join.cjs`が直すのは、複数枚への描画（`WebGLMultipleRenderTargets`）と、影の画像の引き方です。直せない書き方が残っていれば、行番号を出して止まります。

- 1つの`mount`が、WebGLの枠を1つ使う。ブラウザは1ページに十数個までしか持てないので、並べるときは、画面に近い物だけを`mount`する
- `mount`は最初に空と波を計算するので、数百ミリ秒かかることがある。ページの読み込みの直後ではなく、画面に近づいてから呼ぶ
- 値を渡すだけなら`set`を使う。作り直すと、空と波の計算が最初からになる
- 読み上げ用の名前は、海の場面の物が付いている。自分の場面の内容に合わせて`view.canvas.setAttribute("aria-label", "…")`で書き直す
- `mount`は、WebGL 2が使えないときと、計算に要る機能がGPUに無いときに、例外で知らせる。`try`で受けて、理由を画面に出す
- R3Fの`<Canvas>`の中には入らない。R3Fで組むなら、同じシェーダーを使った`island/`の`sky.ts`・`waves.ts`・`Ocean.tsx`から始める

## 重さを調整する値

| 値 | 場所 | 変えると |
|---|---|---|
| `LIGHT` | `stage.js` | 軽い設定にする条件。GPUの無い環境と、指で操作する端末で真になる |
| `N` | `waves.js` | 波の画像の一辺（2のべき乗）。半分にすると、逆FFTの計算が約4分の1になる |
| `RINGS`・`SECTORS` | `water.js` | 海の網の細かさ |
| `PANO_W` | `clouds.js` | 空の画像の横幅。雲の細かさと重さが決まる |
| `quality` | `stage.js` | 描く解像度の倍率。遅い端末では、実行中に自動で下がる |
