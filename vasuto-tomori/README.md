# VASUTO 月の帰り道

見下ろしの3Dアクション。物語の正本は `docs/monogatari-kanzen.md`。小さな街から八つの国と古代塔へ旅をして、灯りを一つずつ持ち帰る。

- 人物の体と絵、動き、音は `../vasuto-3d/src` をそのまま読む（`@hito`）。人物は向こうで直す
- 部品は `../vasuto-3d/node_modules` を使う。はじめの一回だけ `cd ../vasuto-3d && npm ci`、つぎに `ln -s ../vasuto-3d/node_modules node_modules`
- `npm run build` で `dist/` にできる

| 置き場所 | 中身 |
|---|---|
| `src/look.ts` | 色、光の地図、塗り |
| `src/build.ts` `src/parts.ts` | 形を積む道具、家・木・道具 |
| `src/town.ts` `src/land.ts` `src/shelf.ts` `src/dress.ts` | 街、八つの国と塔、時計塔の贈り物、ぬしのまわりの景物 |
| `src/being.ts` `src/foe.ts` | 歩く人物、怨霊と番人 |
| `src/battle.ts` `src/waza.ts` | 戦い（連、見切り、陰陽、敵の波）、波動の見た目 |
| `src/game.ts` | 遊びの流れ |
| `src/story.ts` `src/words.ts` | 物語の言葉（序章から後日譚）、国の三つの顔の説明 |
| `src/meishi.ts` | 名シーン「序章と旅立ち」十場面。立ち位置、カメラ、言葉を一行足せば場面が増える |
| `src/film.ts` | 幕あいのムービー32本（序章、国に着く、章の終わり、塔、終章、名シーン集の十場面）。カメラ、立ち位置、芝居、空の色を並べた台本 |
| `src/katana.ts` | サクラの刀「待宵桜」。刀身、花びらの鍔、藍の鞘、紐巻きの柄、鈴、舞う花びら |
| `src/art/` | 会話で前に立つ、設定画の切り抜き十枚 |
| `src/yori.ts` | 各国の寄り道八つ |
| `src/skill.ts` | 技の成長（七つの道、三段ずつ） |
| `src/letter.ts` | 旅の手紙（育てた人の写しを合い言葉で送る。通信なし、個人の情報なし） |
| `src/coop.ts` | 一台の画面で四人まで（ゲームパッド。START で参加） |
| `docs/` | 依頼文 |
