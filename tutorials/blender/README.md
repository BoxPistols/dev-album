# Blenderの模型づくり

Dev Albumの「AIと灯台を作り、検査する」（`/threejs/modeling/lighthouse`）で使うファイル。

| 場所 | 中身 |
|---|---|
| `lighthouse/SPEC.md` | 灯台の仕様。AIに渡した物 |
| `lighthouse/check.py` | 書き出したGLBを、仕様と比べる検査 |
| `lighthouse/build.py` | 灯台を作るスクリプト。測定の4回目に、AIが最初に書いた物 |
| `lighthouse/shoot.py` | 4方向から撮る |
| `broken/make.py` | 1か所ずつ壊した模型を作る |
| `trials/` | 測定のほかの回にAIが書いたスクリプト（手を加えていない）と、結果の記録 |

`crane/`は、次のページのために用意している、動かせる港のクレーン。仕様・検査・撮影の道具と、5回の測定でAIが書いたスクリプト（`crane/trials/`、手を加えていない）が入っている。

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
