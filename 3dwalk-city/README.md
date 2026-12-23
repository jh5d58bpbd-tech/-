# アリスガーデン〜流川 3Dウォーク

広島のアリスガーデンから流川通り・薬研堀通りまで（約485×530m）を、ブラウザで自由に歩けるページ。

- 見る: `cd viewer && python3 -m http.server 8000` → http://localhost:8000
- `viewer/index.html` 画面 / `city.js` 街の組み立て（外壁・看板・灯り・路面） / `walk.js` 操作と地図 / `city.json` 建物と道のデータ
- データの作り直し: `pip install pyarrow shapely requests numpy` → 作業フォルダで `python3 fetch_overture.py theme=buildings/type=building theme=transportation/type=segment theme=base/type=land_use theme=base/type=infrastructure theme=base/type=land` → `python3 fetch_plateau.py GMLフォルダ` → `python3 build_city.py 作業フォルダ ../viewer GMLフォルダ`
  （Overture は古い版が消えるので、`fetch_overture.py` の日付を最新の版に直す）

## 現在地との連動（viewer/link.js）
- 「現在地と連動」で、GPSとコンパスに合わせて街の中を動く。位置は端末の中だけで使い、保存も送信もしない
- 使うには https の公開先が必要（claude.ai のページでは位置情報が使えない）。範囲外や屋内では「おためしで歩く」で試せる
- 方位は磁北を約8度補正（概算）。ホーム画面に追加するとアプリのように開く

## 友達と歩く（viewer/friends.js）
- claude.ai の同席機能（room）を使う。サーバー・費用なし。ページに招待された人のうち、同じ合言葉の人だけが同じ部屋に入る（6人まで）
- 送るもの: 名前（8文字）、姿の番号、街の中の位置と向き、手を振る・スタンプ・定型文の番号、非表示にした相手の番号。自由文は送らない
- 実際の現在地から来た位置は、50mのマス目の代表点に丸めて送り、向きは送らない。隣のマスへ移っても45秒は知らせない。連動をやめて手で歩いても、別の場所へワープするまで丸めたまま
- 保存期間は0日。部屋を出るかページを閉じると消える。名前・姿・ブロックした相手は自分の端末にだけ残る
- 6人の上限とブロックは画面側の処理。改造した画面までは防げないので、心配なときは合言葉を変えるか、共有を取り消す

### GPSと友達機能を同時に使う（server/worker.js）
- claude.ai の中では位置情報が使えないため、Cloudflare Workers（ページの配信と通信サーバーを兼ねる）に置く。部屋は1つ、6人まで
- 部屋主の鍵 `OWNER_KEY`（12文字以上）はサーバーの秘密の設定に入れる。ファイルには書かない: `npx wrangler secret put OWNER_KEY`
- 部屋主が1回きり・24時間の招待リンクを出し、使った端末だけが入れる。外した人は即座に切断される
- 位置・名前・姿はメモリで中継するだけで保存しない。保存するのは参加の鍵を変換した値と招待の期限だけ
- ぼかした位置はサーバー側でも45秒に1回しか変えさせない。決めた項目以外は中継しない
- 手元で確認: `npm install` → `npx wrangler dev --var OWNER_KEY:test-owner-key-123` → 別の窓で `npm test`
- 公開: `npm run deploy`

## MUSEとの壁打ち（muse/）
- `muse/相談メモ.md` を直して `python3 muse/build.py` を実行すると、コピー用のページ `muse/page/index.html` ができる

## お店の入口と情報カード（viewer/shops.js ・ shops.json）
- `shops.json` の `cards` が1行1軒。`id`、`name` 仮名、`genre` 業種、`door` 入口の座標（東m, 南m）、`dir` 入口の向き（北0・東90）、`seen` 動画で入口が見えたか、`hours` 営業時間の目安、`note` ひとこと、`permission` 掲載許可、`realName` 実名、`url` 公式、`reserve` 予約
- 差し替え：`hours`・`note` は `shops.json` を直接直す（作り直しても残る）。仮名・業種・色・看板は `pipeline/fronts.py` の表 `T`、入口の位置は `DOORS` を直して作り直す
- 実名とリンクは、お店の許可をもらってから `permission` を `true` にし、`realName`・`url`・`reserve`（https:// だけ）を書く。`false` の店に書くと作り直しの時に止まり、画面にも出ない。ファイル自体は誰でも読めるので、許可のない店の実名は書かない
- 予約や支払いは受けない。公式の画面を別の窓で開くだけ
- いまは流川通りの40軒だけ。通りを増やすときは `DOORS` に足す

## イベント（next/。試作で、街の本体には入れていない）
- `next/events.json` を直すだけで一覧と地図の印が変わる。`shop` は `cards` の `id`、時刻は日本時間、`repeat` は `weekly` か空。終わったものは自動で消える
- 試作版の作成: `sh next/build.sh 出力フォルダ`

## 音（viewer/sound.js）
- BGM2曲（夜はゆっくりしたジャズ、昼は軽い曲）と街の音を、その場で合成する。録音や外部の素材は使わないので、使用料も権利の手続きも無い。曲は `SONG` の和音と旋律を直すと変わる
- ざわめきは10人分の声の高さと口の形をでたらめな順に重ねたもの。元になる人の声も、聞き取れる言葉も無い
- 場所ごとの大きさは `mix()`、店の業種ごとのにぎわいは `KIND`（昼、夜、音の種類）。近い3軒は、店の方角から聞こえる
- 最初は必ず消音。音量だけを端末に覚える

## 通行人（viewer/npc.js）
- コンピューターが動かす人。端末の中だけで動き、通信しない。名札は出さない（名札がある人は本物の友達）。友達の画面には別の通行人が見える
- 道の網に沿って歩き、角で行き先を選ぶ。夜は流川・薬研堀、昼は商店街が多い。人数は最大24人で、重い端末では10人まで減らす
- 設定で「なし・少なめ・ふつう」。タップすると手を振る（店の入口が優先）

## 現実に近づけた方法（2026年12月）
- `pipeline/fetch_plateau.py GML 写真` → `pipeline/plateau_lod2.py GML 写真 lod2.json` → `pipeline/build_city.py PARQUET 出力 GML lod2.json`
- LOD2（歩ける範囲の921棟のうち511棟）は屋根の面から立体を組み直す。壁の写真は色と窓の並びの型を測るだけに使い、ページには入れない（実在の看板が写るため）
- LOD1の範囲は、通りの車載動画から拾った色の割合で塗る。動画、人の顔、車のナンバー、店名は入れない
- 店構え：`pipeline/fronts.py` の表（通り・左右・道のりごとの仮名、業種、店構え、色、看板）→ `python3 fronts.py ../viewer/city.json ../viewer/shops.json`。店の差し替えはこの表を直すだけ。`city.json` を作り直したら、これも作り直す
- 国のデータに無い建物2棟（表の `EXTRA`）は、動画からの目測で足した
- `viewer/mat.jpg` は Poly Haven（CC0）の worn_asphalt / concrete_wall_006 / granite_tile を白黒にして、赤・緑・青の1枚にまとめたもの
- 街は80m角に分け、見えない区画と150mより遠い小物は描かない

## 実データのもの
建物の位置と輪郭、建物の高さ（3D都市モデルの実測値。対応づけできた棟）、道・アーケード・市内電車の位置、自販機・信号・ポスト・街路樹・ベンチの位置、通りと公園の名前。

## 仮のもの
- 建物の高さのうち、3D都市モデルと対応づけられなかったもの（地図の階数、または面積から推定）
- 外壁・窓・店先・看板（すべて一般名詞で、実在の店名は使っていない）、道幅、街灯、アーケードの高さ（9m）、電柱・電線・自転車・植栽・赤ちょうちんの配置
- 広場の遊具・彫刻・舗装の柄は再現していない

## 出典（公開時は表示が必要）
© OpenStreetMap contributors (ODbL) / Overture Maps Foundation / doi:10.5281/zenodo.8174931 (CC BY 4.0) / 3D都市モデル（Project PLATEAU）広島市（2024年度）を加工して作成
