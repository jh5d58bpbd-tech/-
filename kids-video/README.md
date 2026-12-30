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
