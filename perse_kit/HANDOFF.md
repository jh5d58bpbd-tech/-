# HANDOFF：パース制作の強化（第1〜7段階）

## 1. やったこと
| 段階 | 内容 |
|---|---|
| 1 仕上げ材ライブラリ | カタログ写真から床シート24品番を登録。品番指定で比較、採用すると仕上げ表に入る。未登録は写真を求めて止まる |
| 2 提案セット | パース4枚＋仕上げ表＋概算（単価表にある項目だけ）を単体HTMLに。仕入値・掛率は出さない |
| 3 写真の差し替え | 洗面所の写真で1案／4案。範囲の外の画素は元のまま |
| 4 昼と夜 | 同じ角度の8枚。白飛び・暗すぎは露出を自動調整 |
| 5 3Dと静止画 | 歩ける3D＋静止画8枚の単体HTML（9.7MB、ネット不要） |
| 6 品質チェック | 席数・寸法・名前の漏れ・明るさ・重さを一覧に。自動では直さない |
| 7 図面 | 平面・展開・詳細（断面2つ）・仕上げ表・照明コンセント図。パースと同じモデルから出力 |

## 2. 変更ファイル一覧
すべて新規の `perse_kit/`。パース本体（perse_handoff）と見積りツールは読むだけで、書き換えていない。
使い方は `README.md`。

## 3. 動作確認の結果
- 席数：カウンター8、個室8、半個室4 は図面と一致。掘りごたつは図面に席の描き込みがない（モデルは座布団4）。
- 3D：ネットを切った状態の Chromium（スマホ幅）で、移動先の切替、昼夜の切替、静止画の表示を確認。エラー0、通信0。
- 昼夜：4画角すべてで昼と夜のカメラ位置が一致。8枚とも明るさは目安内。
- 写真：4案とも範囲の外で変わった画素は0。
- お客様向けHTMLに「定価・掛率・仕入」の文字がないことを確認。
- 寸法変更：テスト用の変更で、承認前は反映されず、承認後にモデルへ反映されることを確認（図面とパースの描き直しまでは通していない）。

## 4. 残っている課題
- **図面と違う寸法2件**（直していない）：個室の下の壁 2665→2600（-65）、カウンター左端 2545→2580（+35）。
- 図面のカウンター前タイル範囲の斜めの角が、モデルでは四角。
- 高さ、照明・コンセント位置、仕上げの多くは仮定。品番が決まっているのは仮当ての例だけ。
- 図面の読み取りは自動ではない（人が見て数値にする）。図面側の変更は `zumen.py 変更` で数値を入れる。CADのように図をなぞって直すことはできない。
- 寸法を変えても、元のシーンに直書きされた数値は一緒に動かないことがある（コマンドが注意を出す）。
- 詳細図は下地・見切り・固定方法を描いていない。トイレの展開図は新しい図面セットにない。
- 個室は昼と夜の差がほとんどない（窓がすりガラスの建具で、日光を入れていない）。
- 3Dはペンダントの球が白く飛ぶ。実機のスマホは未確認。
- 床の色はカタログ写真から採ったもの。ノンスキッドは防滑シートで、店内に使えるかは要確認。
- 名前の漏れ検査は `禁止語.txt` を作るまで、一般的な形（会社名・電話・住所など）だけ。画像内の文字は目で確認。
- 元の `drawings/dshop` の図面と仕上げ表は、今のモデルより古い。

## 5. 次にやること
1. 上の寸法2件を、図面どおりに直すか決める。
2. 天井高・カウンター高さ・階段の高さを現調で確認する。
3. `禁止語.txt` にお客様名・店名を書いて、点検をもう一度かける。
4. 仕上げ材の品番を決める（未登録ならカタログ写真を用意する）。

## zip に入っているファイル
- .gitignore
- HANDOFF.md
- README.md
- check.py
- daynight.py
- finish.py
- finishes/images/サンゲツ_PX-201.png
- finishes/images/サンゲツ_PX-202.png
- finishes/images/サンゲツ_PX-203.png
- finishes/images/サンゲツ_PX-216.png
- finishes/images/サンゲツ_PX-217.png
- finishes/images/サンゲツ_PX-218.png
- finishes/images/サンゲツ_PX-219.png
- finishes/images/サンゲツ_PX-220.png
- finishes/images/サンゲツ_PX-221.png
- finishes/images/サンゲツ_PX-230.png
- finishes/images/サンゲツ_PX-231.png
- finishes/images/サンゲツ_PX-530.png
- finishes/images/サンゲツ_PX-531.png
- finishes/images/サンゲツ_PX-532.png
- finishes/images/サンゲツ_PX-550.png
- finishes/images/サンゲツ_PX-570.png
- finishes/images/サンゲツ_PX-571.png
- finishes/images/サンゲツ_PX-572.png
- finishes/images/サンゲツ_PX-951.png
- finishes/images/サンゲツ_PX-952.png
- finishes/images/サンゲツ_PX-953.png
- finishes/images/サンゲツ_PX-961.png
- finishes/images/サンゲツ_PX-962.png
- finishes/images/サンゲツ_PX-963.png
- finishes/library.json
- jobs/写真_洗面所.json
- jobs/案件D_仕上げ.json
- jobs/案件D_提案.json
- jobs/案件D_昼夜.json
- jobs/案件D_点検.json
- lib/finishes.py
- lib/model.py
- lib/paths.py
- lib/register_catalog.py
- lib/scene_run.py
- lib/texture.py
- lib/walk_scene.py
- out/案件D/3D/3Dと静止画.html
- out/案件D/仕上げ表.md
- out/案件D/仕上げ表.xlsx
- out/案件D/図面/図面セット.pdf
- out/案件D/提案セット/ご提案.html
- out/案件D/提案セット/パース_カウンター席.jpg
- out/案件D/提案セット/パース_個室.jpg
- out/案件D/提案セット/パース_入口から店内.jpg
- out/案件D/提案セット/パース_掘りごたつ席.jpg
- out/案件D/提案セット_見本/ご提案_見本.html
- out/案件D/提案セット_見本/パース_カウンター席.jpg
- out/案件D/提案セット_見本/パース_個室.jpg
- out/案件D/提案セット_見本/パース_入口から店内.jpg
- out/案件D/提案セット_見本/パース_掘りごたつ席.jpg
- out/案件D/昼夜/1_入口から店内_夜.jpg
- out/案件D/昼夜/1_入口から店内_昼.jpg
- out/案件D/昼夜/2_カウンター席_夜.jpg
- out/案件D/昼夜/2_カウンター席_昼.jpg
- out/案件D/昼夜/5_個室_夜.jpg
- out/案件D/昼夜/5_個室_昼.jpg
- out/案件D/昼夜/7_掘りごたつ席1_夜.jpg
- out/案件D/昼夜/7_掘りごたつ席1_昼.jpg
- out/案件D/比較_床_カウンター席/PX-202.jpg
- out/案件D/比較_床_カウンター席/PX-218.jpg
- out/案件D/比較_床_カウンター席/PX-570.jpg
- out/案件D/比較_床_カウンター席/今の仕上げ.jpg
- out/案件D/比較_床_カウンター席/比較.html
- out/案件D/点検結果.md
- out/洗面所/案1.jpg
- out/洗面所/案2.jpg
- out/洗面所/案3.jpg
- out/洗面所/案4.jpg
- out/洗面所/比較.html
- out/洗面所/範囲の確認.jpg
- photo.py
- proposal.py
- vendor/three.LICENSE.txt
- vendor/three.min.js
- walk.py
- zumen.py
