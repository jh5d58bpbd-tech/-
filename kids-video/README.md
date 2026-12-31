# すいとびびのあかりやさん（子供向け動画・広島弁）

- out/ … 完成動画（容量が大きいので Git には入れていない）
- SCRIPT-01-hiroshima.md … 1本目の台本・歌詞（広島弁）
- thumbs/ … サムネイル
- assets/ … 元絵から作った切り抜き・背景（顔・衣装・色は元絵のまま。まばたきと口の差分だけ追加）
- src/episodes.py … 台本・歌詞・メロディー。言葉を変えるときはここ
- src/audio.py … 歌・台詞・伴奏 ／ src/sing.c … 歌声エンジン（hts_engine_API を使う） ／ src/render.mjs … 映像 ／ build.sh … 書き出し
- 必要なもの：ffmpeg、Python（numpy scipy opencv-python-headless soundfile pyopenjtalk-plus）、Node（@napi-rs/canvas @expo-google-fonts/mochiy-pop-one）

## 第1話「おてつだいのあかり」
素材 `src/tale_assets.py`、台本・歌 `src/episodes.py` の `ep4`、映像 `src/tale.mjs`、書き出し `./build.sh 作業フォルダ 4`

## 第2〜6話
台本・歌 `src/episodes.py` の `ep5`〜`ep9`、映像 `src/stories.mjs`、書き出し `./build.sh 作業フォルダ 5 6 7 8 9`（1つ目の素材づくりは第1話と同じ）

## 第1〜6話の声（VOICEVOX。無料・登録なし）
- `src/voice.py` が、手元で動かした VOICEVOX Engine（127.0.0.1:50021）に台詞と歌を頼む。`src/audio.py` は話数4以上でこれを使う（1〜3は以前の声のまま）
- 役と声：すい＝満別花丸、着物の女性＝九州そら、未来着物の少女＝四国めたん、宇宙飛行士＝白上虎太郎、しずくちゃん＝ずんだもん、びび＝中国うさぎ、猫＝猫使ビィ、歌の音程づくり＝波音リツ
- どの声も「VOICEVOX:名前」を書けば商用でも使える（各声の policy.md で確認）。説明欄のクレジットは消さない
- 台詞ごとに3とおり作り、速さ（1秒に話す音の数）と抑揚の数字で選ぶ。気持ちの分け方は `mood`、速さの目標は `GOAL`
- 声が出ている間は音楽と効果音を半分に下げる

## ポーズ
- `poses/cut/` … 6キャラ×5ポーズの透過PNG、一覧は `poses/itiran.jpg`
- `src/pose_matte.py`（白い背景を抜く）→ `src/pose_assets.py`（口とまばたきを付ける）→ `assets/tale/pose/`。どの場面でどのポーズにするかは `src/tale.mjs` の `pick`
