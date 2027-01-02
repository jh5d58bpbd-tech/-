# 環境の部品（岩・木・下草・家の部材・面の質感）

すべて Blender の Python だけで作る。元になる絵や外の素材は使わない。

1. `atai.json` … 数字は全部ここ。`zentai`（全部に掛かる倍率）→ 種類 → 一つずつ、の三段。`jougen` は三角形の上限。数字は Geometry Nodes の入力としても残る（作業場所の .blend を開けば、Blender の画面でも動かせる）
2. `python tsukuru.py 作業場所 品の名…` … 形を作り、軽くし、焼く。品ごとに並べて回せる（4つまで）
   - `fushi.py` 式を書くとノードになる道具 ／ `katachi.py` 岩・木（SDF）、下草・家の部材 ／ `hyomen.py` くり返す面 ／ `zaishitsu.py` 質感（ふちの摩耗・ほこり・傷・粗さのむら・さび） ／ `yaku.py` 軽量化と焼き込み
   - 軽量化は Decimate と QuadriFlow の両方を試し、元の面とのずれが小さいほうを使う
3. `python dasu.py 作業場所 出力先` … `kit_moto.glb`・質感の層・葉の場所。glb は `gltfpack -cc -kn -km -kv -noq` で圧縮し、`vasuto-tomori/src/kit/` に置く

ゲーム側は `vasuto-tomori/src/kit.ts`（束ねて一度に描く・遠近の切り替え・見えない物を描かない）と `look.ts` の `KIT`（質感）。
