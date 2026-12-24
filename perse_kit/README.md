# perse_kit：パース制作の追加ツール

パース本体（perse_handoff）と見積りツールは別の場所にあり、`PERSE_HOME`・`QUOTE_HOME` で指定する。本体のファイルは書き換えない。
必要なもの：Python 3.13、bpy 5.3、opencv-python-headless、numpy、pillow、openpyxl、IPAゴシック。

## 案件の始め方
1. `python3 intake.py new 案件名`（名前にお客様名を使わない）→ `cases/案件名/` に図面・写真・要望を入れる
2. `python3 intake.py check cases/案件名` → 足りないものと決められないことが `受付まとめ.md` に出る

## 納品までの順番（案件D の例）
| 順 | やること | コマンド |
|---|---|---|
| 1 仕上げ材 | 見本帳・一覧・比較・採用 | `presets.py` ／ `finish.py list` ／ `finish.py compare jobs/案件D_仕上げ.json サンゲツ 床:カウンター席 PX-202 PX-218` ／ `adopt` |
| 2 静止画（昼夜） | 内装 → 追加の面 → 外観 | `daynight.py jobs/案件D_昼夜.json out/案件D/昼夜` ／ 同 `案件D_昼夜_追加.json` ／ `exterior.py out/案件D/昼夜` |
| 3 差し替え | 1案・4案・比較表・採用 | `photo.py jobs/写真_見本.json all` ／ `--採用 2` ／ `--床 品番` |
| 4 移動3D | 焼き込み → 単体HTML | `walk.py three`（初回）→ `bake jobs/案件D_昼夜.json` → `pack` 同 |
| 5 図面 | 平面・色分け・展開・詳細・仕上げ表・照明・工事順序 | `zumen.py` ／ 寸法変更は `zumen.py 変更 ZH1 6700 "理由"` → `承認 1` |
| 6 提案セット | HTML・PDF・料金表 | `teian.py jobs/案件D_提案セット.json`（`--公開用` で匿名） |
| 7 点検 | 席数・寸法・名前・画像・HTML | `check.py jobs/案件D_点検.json` |
| 8 まとめ | zip | `package.py` |

先に試し描きするときは `--draft`。描き直しは内装の昼夜が1面あたり数分（この作業機は4コア）。

## 納品の出し方
- お客様へ送る：`out/<案件>/提案/ご提案.pdf`（または `.html`）と `out/<案件>/3D/3Dと静止画.html`
- 職人へ渡す：`out/<案件>/図面/図面セット.pdf`
- 送る前に `check.py` の「要確認のまとめ」を読む。`社内メモ.md` は送らない
- 送り主の名前と連絡先は `jobs/brand.json`（公開リポジトリに置かない）

## 決まり
- 図面・現調・写真・要望を正とする。レイアウト・寸法・席数・動線は勝手に変えない。
- 未登録の品番は作らない（カタログ写真かサンプル画像を求める）。金額は単価表にある項目だけ。
- お客様名・店名・会社名を入れない。`禁止語.txt`（1行1語・配らない）を置くと点検で探す。
- お客様向けのファイルに仕入値・掛率を出さない。`社内メモ.md` は送らない。

## 公開リポジトリに無いもの
jobs/（案件ごとの設定と brand.json）、cases/、out/、finishes/images/、vendor/three.min.js は zip にだけ入れる。
