# VASUTO 灯りの街（作り直し）

見下ろしの3Dアクション。小さな街から四つの国へ出て、灯りを三つずつ持ち帰る。

- 人物の体と絵、動き、音は `../vasuto-3d/src` をそのまま読む（`@hito`）。人物は向こうで直す
- 部品は `../vasuto-3d/node_modules` を使う。はじめの一回だけ `cd ../vasuto-3d && npm ci`、つぎに `ln -s ../vasuto-3d/node_modules node_modules`
- `npm run build` で `dist/` にできる

| 置き場所 | 中身 |
|---|---|
| `src/look.ts` | 色、光の地図、塗り |
| `src/build.ts` `src/parts.ts` | 形を積む道具、家・木・道具 |
| `src/town.ts` `src/land.ts` | 街、四つの国 |
| `src/being.ts` `src/foe.ts` | 歩く人物、怨霊と番人 |
| `src/battle.ts` `src/waza.ts` | 戦い（連、見切り、陰陽、敵の波）、波動の見た目 |
| `src/game.ts` | 遊びの流れ |
| `src/words.ts` | 言葉すべて |
| `docs/` | 依頼文 |
