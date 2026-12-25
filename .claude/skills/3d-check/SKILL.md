---
name: 3d-check
description: 3D街歩き（3dwalk-city）を画面で動かして確かめる。viewer/ や server/ を変えた後、不具合を調べる時、重さを測る時に使う。
---
`cd 3dwalk-city` してから使う。部品は初回に自動でそろう。

- 動かす：`bash tests/run.sh "rl.js phone solo" "xt.js"`。3つずつ順に動き、末尾6行だけ出る。全文は `tests/out/`。1組は最長100秒なので、1回の呼び出しは3つまで。
- 見る：`bash tests/shots.sh rl_phone_solo_hit …` のあと `tests/out/s.png` を1回だけ見る。
- 店名：`python3 -I tests/names.py | tail -2`（同じ・含むが空なら合格）。
- サーバー：`bash tests/server.sh`（39項目。`server/` を変えた時と、大きい納品の前）。
- 画面の種類：phone 幅390、se 幅320、land 横向き、phone2 は人に見せる写真用。

| 変えた所 | 動かすもの |
|---|---|
| 灯りの輪・札の箱 | `rl.js phone solo` `rl.js se solo` `rl.js land bots` `fu.js phone` `rg3.js trio` `rg3.js rally` `rg2.js` |
| 妖の裏側 | `ur.js phone look` `ur.js phone game` `ur.js phone friend` `ur.js phone doors` `ur.js se game` `ur.js land look` `uy.js phone` `us.js`（見比べ `uv.js pc start river`、近くの絵 `uc.js phone`、重さ `uw.js phone river` `uw.js phone river still`）。近景は `nc.js pc 千代 祠`、色の輪は `uz.js phone`、行き来の漏れは `ue.js phone`。幻獣は `gk.js pc moon street puddle koi sagi anago dive`、今夜のうろこは `gu.js phone`（se・land も）、段階と揺れの設定は `gs.js phone` |
| 画面の表示 | `qt.js phone menu`（se・land・pc も）。メニューの中のボタンは、検査では `p.click` か `p.menu()` で開けてから押す |
| 七色の夜・六人と一枚 | `na.js phone seven` `na.js phone bai` `na.js phone six`（重さは `cp.js street` `cp.js seven`） |
| 五色の灯り・六人の夜 | `ma.js phone five` `ma.js phone six` `fr.js`（重さは `cp.js five` `cp.js park` `cp.js six`） |
| ルミエの庭・帰りの一言 | `new.js phone lumie` `lw.js phone` `fw.js` `by.js phone 0 3` `by.js phone 3 6` |
| 七番線・DJ・二人遊び | `new.js se club` `duo2.js` `duo3.js` `duo4.js` |
| お店の遊び | `gm.js se 0 4` `gm.js se 4 10` `gm.js se 10 4` |
| 入口・地図・ナビ | `xt.js` `door.js night phone` `nv.js se` |
| 初めての流れ・案内 | `hj.js phone` `hj.js se walk` `hj.js land` `hj.js phone bench` `ho.js` `s0.js phone` `s0.js se` `gd.js` `mh.js phone` `te.js` `fd.js` |
| 重さ（見た目を足した時） | `cp.js fest` `cp.js dance` `cp.js lsit`（1つずつ。混ざると数字が狂う） |

結果に「★要確認」が出たら、その `tests/out/` の全文を読む。`door.js` は重いので、ほかと一緒に動かさない。1回だけの失敗は同じものをもう一度動かす。2回とも失敗したら不具合として直す。テストを消したり弱めたりして通さない。
