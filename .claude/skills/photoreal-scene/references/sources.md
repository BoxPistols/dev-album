# 出典の一覧

部品と技法が、どの公開資料に基づくかの一覧です。使った先の作品でも、使った技法の行を写して、出典として残してください。
どの資料も、誰でも読める場所に公開されています。非公開の資料・社内の資料・実在の製品の図面は使っていません。

## 決まり

- 根拠にするのは、公開されていて、ほかの人も同じ文面を確かめられる物だけにする。仕事で知ったこと、限られた人だけが読める資料、出どころの分からない画像や模型は使わない
- 参考にした物は、その日のうちに、URL・著者・利用の条件を残す。後から探すと、同じ物が見つからないことがある
- 公開コードは、読めることと、写してよいことが別になる。利用の条件を先に確かめる。GPLのコードは、式と考え方だけを学び、書き方は自分で決める
- 出典のある値と、見た目で決めた値を分けて書く。見た目で決めた値は、下の表に載せない
- 新しい技法を足したら、この表にも足す。dev-albumの中では、`client/src/data/sources-threejs*.ts`に引用を登録し、`pnpm check:sources`で原文と照合する。この表のURLが登録済みかは、テストが見張る

## 空と雲

| 技法 | 使う部品 | 出典 | 条件 |
|---|---|---|---|
| 大気の散乱を小さな表に分けて計算する（Sébastien Hillaire、2020年の論文） | `sea/sky.js` | https://raw.githubusercontent.com/sebh/UnrealEngineSkyAtmosphere/183ead5bdacc701b3b626347a680a2f3cd3d4fbd/README.md | MIT |
| 空気・ちり・オゾンの係数 | `sea/sky.js` | https://raw.githubusercontent.com/sebh/UnrealEngineSkyAtmosphere/183ead5bdacc701b3b626347a680a2f3cd3d4fbd/Application/SkyAtmosphereCommon.cpp | MIT |
| 粗い形を、細かいノイズで削る雲（Andrew Schneider、2015年の講演） | `sea/clouds.js` | https://raw.githubusercontent.com/godotengine/godot-demo-projects/64e8cd6dd1495acf1dfa1461d632b9b18abeab0e/3d/sky_shaders/sky_volumetric_clouds.gdshader | MIT |
| 雲の中で何度も散る光の近似（Christopher Kullaほか、2013年の講演） | `sea/clouds.js` | https://raw.githubusercontent.com/fpsunflower/ckulla/cec05ec5b328d152d782da039aef87e1e226e052/index.html | 書誌だけを参照 |
| 整数だけで作る乱数（pcg3d。Mark JarzynskiとMarc Olano、2020年） | `sea/clouds.js`、`island/sky.ts`の`pcg3` | https://raw.githubusercontent.com/markjarzynski/PCG3D/master/pcg3d.hlsl | MIT。コードを写した。写した先にも、著作権の表示とライセンスの全文（`client/src/features/threejs/LICENSE-pcg3d.txt`）を添える |

## 波と水

| 技法 | 使う部品 | 出典 | 条件 |
|---|---|---|---|
| 波の強さから、逆FFTで海面を作る（Christopher J. Horvath、2015年の論文） | `sea/waves.js` | https://raw.githubusercontent.com/blackencino/EncinoWaves/b7db46962e8405e2c7fb91b3eb7fda03d78489d4/README.md | Apache 2.0 |
| 風速と吹き渡る距離から決める、波の強さ（JONSWAP） | `sea/waves.js` | https://raw.githubusercontent.com/wafo-project/pywafo/a7f8e50ea2cc188461249818efd58afa47c68d86/src/wafo/spectrum/models.py | 式だけを参照 |
| 風の向きのまわりに、波を配る割合（DonelanとBanner） | `sea/waves.js` | https://raw.githubusercontent.com/blackencino/EncinoWaves/b7db46962e8405e2c7fb91b3eb7fda03d78489d4/src/EncinoWaves/DirectionalSpreading.h | Apache 2.0 |
| 波の長さと速さの関係 | `sea/waves.js` | https://raw.githubusercontent.com/blackencino/EncinoWaves/b7db46962e8405e2c7fb91b3eb7fda03d78489d4/src/EncinoWaves/Dispersion.h | Apache 2.0 |
| 傾きのばらつきから求める、太陽と空の反射（Bruneton・Neyret・Holzschuch、2010年の論文） | `sea/water.js` | https://raw.githubusercontent.com/jdupuy/whitecaps/dfeaa0bdbcc74ff64926cf55bcc5e7ca83c1f70c/ocean.glsl | BSD系 |
| 角度で変わる反射の割合（Christophe Schlick、1994年の論文） | 水・塗装・ガラスの全部 | https://en.wikipedia.org/w/index.php?title=Schlick%27s_approximation&oldid=1379971082 | 式だけを参照 |
| 水面の網を底へ動かして求める、光の揺らぎ（Evan Wallace） | `sea/deep.js` | https://raw.githubusercontent.com/evanw/webgl-water/master/renderer.js | MIT |
| 水が光を吸う割合（HaleとQuerry、1973年の測定値） | `sea/deep.js` | https://raw.githubusercontent.com/polyanskiy/refractiveindex.info-database/main/database/data/main/H2O/nk/Hale.yml | 数値だけを参照 |

## 地形と物

| 技法 | 使う部品 | 出典 | 条件 |
|---|---|---|---|
| 斜面に沿って溝を刻む（Clay John、2020年。Rune Skovbo Johansen、2025年） | `flight/land.js` | https://raw.githubusercontent.com/korbindeman/bevy_erosion_filter/v0.3.0/THIRD-PARTY-NOTICES.md | MPL 2.0。考え方だけを参照 |
| ノイズの重ね方と、とがった稜線 | `flight/land.js` | https://raw.githubusercontent.com/patriciogonzalezvivo/thebookofshaders/master/13/README.md | 考え方だけを参照 |
| ノイズの格子をつなぐ、5次の曲線 | ノイズを使う部品の全部 | https://raw.githubusercontent.com/patriciogonzalezvivo/thebookofshaders/master/11/README.md | 考え方だけを参照 |
| 翼の断面（NACA 4桁系列） | `flight/plane.js` | https://en.wikipedia.org/w/index.php?title=NACA_airfoil&oldid=1382969327 | 式だけを参照 |
| 毎回同じ並びになる乱数（Mulberry32） | 物を散らす部品の全部 | https://raw.githubusercontent.com/bryc/code/master/jshash/PRNGs.md | パブリックドメイン |

## 画面の仕上げと、照明

| 技法 | 使う部品 | 出典 | 条件 |
|---|---|---|---|
| にじみ。明るい1点の重みを下げてから縮める | `sea/stage.js` | https://raw.githubusercontent.com/blender/blender/v4.2.0/source/blender/compositor/realtime_compositor/shaders/compositor_glare_bloom_downsample.glsl | GPL。考え方だけを参照し、コードは写さない |
| 自動露出 | `sea/stage.js` | https://raw.githubusercontent.com/google/filament/v1.51.0/docs/Filament.md.html | Apache 2.0 |
| 明るさを画面の色へ直す変換（AgX、Troy Sobotka） | `sea/stage.js` | https://raw.githubusercontent.com/sobotka/AgX/a66ad4b1e74952531d95634d60fe25de0025462e/config.ocio | 条件の記載を見つけられなかった |
| AgXを近い式で表した係数 | `sea/stage.js` | https://raw.githubusercontent.com/mrdoob/three.js/r160/src/renderers/shaders/ShaderChunk/tonemapping_pars_fragment.glsl.js | MIT |
| 商品の色を保つ変換（Khronos PBR Neutral） | `starters/product.js` | https://raw.githubusercontent.com/KhronosGroup/ToneMapping/main/PBR_Neutral/README.md | Apache 2.0（説明の文書はCC BY 4.0） |
| 画素ごとに違う値（しま模様を防ぐ、重ね描きをずらす） | `sea/stage.js`、`sea/clouds.js`、`sea/deep.js` | https://raw.githubusercontent.com/mrdoob/three.js/r182/src/renderers/shaders/ShaderChunk/shadowmap_pars_fragment.glsl.js | MIT |
| 周りを撮った画像を、材質の粗さごとにぼかして使う | `sea/model.js`、`starters/lamps.js`、`starters/product.js` | https://raw.githubusercontent.com/mrdoob/three.js/r160/docs/api/en/extras/PMREMGenerator.html | MIT |

## 自作で、手本にした公開物が無い物

- 船・飛行機・灯台・港・浮き・家の形と塗装、海底と岩、部品の分け方と組み立て。どれも特定の製品や実在の場所を写していない
- `starters/`の部屋・路地・水筒、照明の一覧、平らな面への映り込み、台に焼き込む影、ゲーム用のループ。three.jsの公開されている機能を組み合わせた物

## 確かめた範囲

- 上の公開コードと部品を、単語や記号の並びで機械的に比べた（続けて14個以上一致した所を調べた）。長く一致したのは、ノイズの5次の曲線（決まった式）、くり返しの書き出し、
  three.jsのシェーダーの決まった書き方、AgXの係数だけだった
- その後、名前を消した並び（26個以上）でも比べ直し、乱数の関数`pcg3`が、一覧に無かった公開コードpcg3dの写しだと分かった。
  表とライセンスの文を足した。式の書き方まで変えた写しは、この比べ方では見つからない
- 比べた相手は、この一覧にある物だけになる。一覧に無いコードと偶然似ているかは、調べていない
- 同梱しているthree.js（`assets/three-*.min.js`）は、MIT Licenseの配布物をそのまま入れてある
