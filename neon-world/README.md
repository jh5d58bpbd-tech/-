# NEON KAGURA ― 神域零区

西暦2099年、未来都市と神域が重なる場所。剣の巫女となって、焦り、さみしさ、後悔など、固まってしまった八つの思いをほどき、見送る三人称3Dアクション。血や残酷な表現は入れない。いまは最初のステージ「神域零区」だけを遊べる。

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
| 斬る（三連） | 左クリック／J | 斬 |
| かわす（出だしは無敵） | Space／Shift／K | 躱 |
| 受けとめる（直前なら弾く） | 右クリック／F／L | 守 |
| 必殺・神楽（花が満ちたら） | E／Q | 神楽 |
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
| 巫女と怨霊の造形 | `src/actors/bodies.ts` |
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
- 絵、人物、音はすべてプログラムで生成。外部の素材、サーバー、外部APIは使わない。
- 書体は Reggae One と Zen Kaku Gothic New（SIL OFL 1.1、`src/assets/` に同梱）。
- `?debug` を付けて開くと自動の描画が止まり、`window.game` から場面を進めて検査できる。
