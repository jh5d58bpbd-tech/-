# NEON KAGURA ― 神域零区

西暦2099年、未来都市と神域が重なる場所。体から波動を放つ少女ユキとなり、犬の精霊モクと一緒に、焦り、さみしさ、後悔など、固まってしまった八つの思いをほどき、見送る三人称3Dアクション。血や残酷な表現は入れない。いまは最初のステージ「神域零区」だけを遊べる。

## 動かす
```
npm install
npm run dev      # 手元で確認
npm run build    # dist/ に完成版。どの静的サーバーにもそのまま置ける
```

## 操作
| | PC | スマホ |
|---|---|---|
| 歩く | WASD／矢印 | 左側をなぞる |
| 見まわす | マウス | 右側をなぞる |
| 波動（三連） | 左クリック／J | 波 |
| 大波（ためて離す） | 左クリック長押し／J長押し | 波を長押し |
| かわす（出だしは無敵） | Space／Shift／K | 躱 |
| 受けとめる（直前なら弾く） | 右クリック／F／L | 守 |
| 必殺・神楽（花が満ちたら） | E／Q | 神楽 |
| モクの遠吠え（思いの足を止める） | R | 足あと |
| 会話（戦いは止まる） | T | 吹き出し |
| 一時停止 | Esc／P | 右上 |

続きを作るときは `HANDOFF.md` を先に読む。

## どこを直すか
| 変えたいもの | ファイル |
|---|---|
| 街の色と光 | `src/world/palette.ts` |
| 建物・鳥居・神殿の形 | `src/world/forms.ts` |
| 配置、敵の場所 | `src/world/stage.ts` |
| 石畳と映り込み | `src/world/ground.ts` |
| 空と電子曼荼羅 | `src/world/sky.ts` |
| 操作できる人物の表 | `src/game/cast.ts` |
| ユキとモクの造形 | `src/actors/yuki.ts` |
| 二人目の巫女と怨霊の造形 | `src/actors/bodies.ts` |
| 波動の光と当たり | `src/fx/wave.ts` |
| モクの動きと強さ | `src/game/pal.ts` |
| 会話の画面 | `src/ui/chat.ts` |
| 会話で止める言葉、文字数、停止の長さ | `src/net/rules.ts` |
| 会話サーバー、費用、置き方 | `server/README.md` |
| 動き（姿勢の角度） | `src/actors/poses.ts` |
| 攻撃の強さ、間合い、必殺技 | `src/game/player.ts` |
| 敵の技と体力 | `src/game/enemy.ts` |
| 斬撃、紋、粒子 | `src/fx/effects.ts` |
| 画面全体の仕上げ | `src/fx/post.ts` |
| 画質の6段階と自動調整 | `src/core/quality.ts` |
| 近い物と遠い物の切り替え | `src/world/crowd.ts` |
| 思いの名前と、見送りの言葉 | `src/game/minds.ts` |
| 顔、ざらつき、線の模様 | `src/world/bakes.ts` |
| 画面の文字 | `index.html`、`src/ui/` |

人物は `Rig`（骨組み）と `bodies.ts`（見た目）を分けてある。骨の番号を合わせた形を渡せば、動きはそのままで見た目だけ差し替えられる。文言を変えたら `python3 tools/fonts.py` で書体を作り直す（Python と fonttools、brotli が必要）。

## 決めごと
- three は `0.187.0` に固定。`postprocessing 6.39.6` が 0.188 に対応していないため。
- 絵、人物、音はすべてプログラムで生成。外部の素材と外部APIは使わない。
- 会話は、サーバーを置くまで自分の画面の中だけで動く。`npm run build:net` で作ると、同じ場所のサーバーへつなぐ。
- 書体は Reggae One と Zen Kaku Gothic New（SIL OFL 1.1、`src/assets/` に同梱）。
- `?debug` を付けて開くと自動の描画が止まり、`window.game` から場面を進めて検査できる。
