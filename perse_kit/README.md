# perse_kit：パース制作の追加ツール

パース本体（perse_handoff）と見積りツールは別の場所にあり、`PERSE_HOME`・`QUOTE_HOME` で指定する。本体のファイルは書き換えない。
必要なもの：Python 3.13、bpy 5.3、opencv-python-headless、numpy、pillow、openpyxl、IPAゴシック。

| 段階 | やること | コマンド |
|---|---|---|
| 1 仕上げ材 | 一覧・比較・採用 | `python3 finish.py list` ／ `compare jobs/案件D_仕上げ.json サンゲツ 床:カウンター席 PX-202 PX-218` ／ `adopt …（同じ並びで品番1つ）` |
| 2 提案セット | お客様に送る1ファイル | `python3 proposal.py jobs/案件D_提案.json` |
| 3 写真の差し替え | 1案・4案 | `python3 photo.py jobs/写真_洗面所.json 1`（または `all`） |
| 4 昼と夜 | 同じ角度で2枚 | `python3 daynight.py jobs/案件D_昼夜.json out/案件D/昼夜` |
| 5 3Dと静止画 | ネット不要の単体HTML | `python3 walk.py three` → `bake` → `pack`（jobs/案件D_昼夜.json） |
| 6 品質チェック | 直さず一覧にする | `python3 check.py jobs/案件D_点検.json` |
| 7 図面 | 平面・展開・詳細・仕上げ表・照明 | `python3 zumen.py` ／ `変更 ZH1 6700 "理由"` → `承認 1` |

## 決まり
- 図面・現調・写真・要望を正とする。レイアウト・寸法・席数・動線は勝手に変えない。
- 未登録の品番は作らない（カタログ写真かサンプル画像を求める）。金額は単価表にある項目だけ。
- お客様名・店名・会社名を入れない。`禁止語.txt`（1行1語・配らない）を置くと点検で探す。
- お客様向けのファイルに仕入値・掛率を出さない。`社内メモ.md` は送らない。

## 公開リポジトリに無いもの
jobs/（案件ごとの設定）、out/、finishes/images/、vendor/three.min.js は zip にだけ入れる。
