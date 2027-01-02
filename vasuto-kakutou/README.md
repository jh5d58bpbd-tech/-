# VASUTO 灯りくらべ（仮の題）― 格闘ゲームの土台

「VASUTO 月の帰り道」の人物・国・光をそのまま使う、横から見る一対一の格闘ゲーム。いま動くもの：5人（ユキ・サクラ・マヨイ・マチオ・ミライ）、幅20mの8つの場所、ひとり（強さ三段）・同じ端末でふたり・れんしゅう、奥義の見せ場、指・鍵盤・ゲームパッド。

```
for d in neon-world vasuto-3d vasuto-tomori vasuto-kakutou; do (cd $d && npm install); done
cd vasuto-kakutou
npm run dev     # 遊ぶ（?debug を付けると、確かめ用の k が使える）
npm test        # 画面なしの確かめ（約2秒）：同じ結果になるか・試合が終わるか・強さのかたより
npm run build
```

| ファイル | 役目 |
|---|---|
| `src/kata.ts` | 技の表。強さの調整は、ここの数字だけで行う |
| `src/tatakai.ts` | 戦いの決まり。整数だけ・乱数なし・時計なし。絵と音を知らない |
| `src/aite.ts` | 相手役。人と同じ入力だけで戦う |
| `src/butai.ts` | 決まりの今を読んで、人・国・カメラ・光・音にする |
| `src/ugoki.ts` | 格闘専用の型。ため・当たり・のび、つかみ、跳び攻撃、勝った姿 |
| `src/hikari.ts` | 技の光。花＝当たり、半円＝まもり、二つの輪＝つかみ、ひし形＝耐えた |
| `src/renshu.ts` | 練習の部屋。当たる範囲・こま数・続いた数 |
| `src/te.ts` | 手の入力 |
| `src/main.ts` | えらぶ画面、体力の線、進め方 |
| `tools/tashikame.ts` | 確かめ（npm test） |
| `tools/tsuriai.ts` | 強さの釣り合いをさがす。結果を `kata.ts` に書きうつす |
| `tools/sawaru.cjs` | 本物の鍵盤の入力で、始まりから終わりまで触る |
| `tools/toru.cjs` | 台本どおりに動かして、こまを並べた写真を撮る |
| `tools/hirosa.cjs` | 国の地形から、平らで広い線をさがす |

`.cjs` の道具は、先に `npm run dev -- --port 5199`。Playwright が要る。

前へ歩きつづけると走る（新しいボタンは無い）。つかみは、つかんでから投げる二段。

`@hito` は `../vasuto-3d/src`（人物）、`@tomori` は `../vasuto-tomori/src`（国・光・布・小物）。共用なので、格闘の都合でそちらを書きかえない。
続きを頼む時の文は `PROMPT.md`。
