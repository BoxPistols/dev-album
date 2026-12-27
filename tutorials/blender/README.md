# Blenderの模型づくり

Dev Albumの模型づくり編で使うファイル。灯台は`/threejs/modeling/lighthouse`、クレーンは`/threejs/modeling/crane`のページに対応する。

| 場所 | 中身 |
|---|---|
| `lighthouse/SPEC.md` | 灯台の仕様。AIに渡した物 |
| `lighthouse/check.py` | 書き出したGLBを、仕様と比べる検査 |
| `lighthouse/build.py` | 灯台を作るスクリプト。測定の4回目に、AIが最初に書いた物 |
| `lighthouse/shoot.py` | 4方向から撮る |
| `broken/make.py` | 1か所ずつ壊した模型を作る |
| `trials/` | 灯台の測定のほかの回にAIが書いたスクリプト（手を加えていない）と、結果の記録 |
| `crane/SPEC.md`・`check.py`・`shoot.py` | 動かせる港のクレーンの仕様・検査・撮影 |
| `crane/build.py` | クレーンを作るスクリプト。測定の5回目にAIが書いた物 |
| `crane/broken.py` | 1か所ずつ壊したクレーンを作る |
| `crane/trials/` | クレーンの測定のほかの回にAIが書いたスクリプト（手を加えていない）と、結果の記録 |

クレーンの測定で渡した仕様と検査は、「浮いた形」の項目が無い17項目の物だった。測定の後に足したので、`crane/trials/try-4.py`の模型はいまの検査に落ちる。

動かすには、Python 3.13と`bpy`（Blender本体をPythonから使うためのパッケージ。約1GB）が要る。

```bash
cd tutorials/blender
python3.13 -m venv .venv
.venv/bin/pip install bpy==5.3.1
cd lighthouse
../.venv/bin/python build.py
../.venv/bin/python check.py -- lighthouse.glb
```

## ライセンス

このフォルダのPythonのファイルは、GPL 3.0以降（[LICENSE](./LICENSE)）。リポジトリのほかの部分はMIT。
作った模型には、BlenderのGPLはかからない（[Blenderのマニュアル](https://docs.blender.org/manual/en/5.3/getting_started/about/license.html)）。
