---
name: shokunin-app
description: 職人向けアプリ「出面と請求」（apps/shokunin）を直す・機能を足す・確認する・公開するときに使う。対象ユーザーと機能の軸、デザインのルール、データと外部サービスの扱い、作業の進め方と報告のしかた、ファイルの場所と仕上げの手順が書いてある。
---

# 出面と請求（shokunin-app）の開発

五栄（GOEI）さんの作業用。このアプリを触るときは、最初にここを読んでから動く。

## 誰のためのアプリか
- 外注を使う一人親方・小さい経営者
- 機能の軸：**出面管理・現場管理・外注費管理・現場ごとの利益・請求と入金**
- この軸から外れる機能は、足す前に本人に聞く

## デザインのルール
- 白と黒を基調にする。色は**1色＋警告の赤**だけ
- 余白は多め。数字は大きく
- タップできるものは**48px以上**
- 下部ナビは**4つまで**
- 言葉はやさしく、専門用語は使わない

## データと外部サービス
- データは localStorage だけ（キー `dezura-proto-v1`。写真だけは端末内の IndexedDB `dezura-photos`）
- **ログイン・クラウド・外部API・カード登録が要る機能は、入れる前に必ず本人に確認する**
  - ブラウザの機能でも、中身が外のサーバーに送られるもの（例：音声入力の Web Speech API は、声が Apple や Google のサーバーに送られることがある）は同じ扱いにして確認する
- **既存データを壊す変更はしない**。前の版のデータ・前のバックアップがそのまま読めること（足りない項目は `fix()` で補う）

## 作業の進め方
- **大きな変更の前に、やることを短く示して本人の確認を待つ**
  - 大きい：新しい機能、画面の作り・ナビ・データの形・デザインの方向を変える
  - 小さい：表示の崩れ・言葉づかい・不具合の修正 → 確認なしで進めてよい
- **変更のたびに `apps/shokunin/pwa/sw.js` の `VERSION` を上げる**
- 完了したら、**変更点と動作確認の結果を短く報告する**（確かめられなかったことも書く）
- 本人の指示書の番号と、アプリの中の番号（VERSION）は違う（例：指示書 v12 ＝ アプリ v17）

## ファイルの場所
| もの | 場所 |
|---|---|
| 本体（スマホに入れる版） | `apps/shokunin/pwa/index.html`（HTML・CSS・JS が1つのファイル。外のライブラリなし） |
| 電波なしで開く仕組み | `apps/shokunin/pwa/sw.js`（`const VERSION = "v…";`） |
| テスト用URLの版 | `apps/shokunin/prototype/index.html`（pwa から作る。下を参照） |
| 変更の記録 | `apps/shokunin/prototype/README.md`（詳しく）・`apps/shokunin/pwa-README.md`（短く） |
| 画面の見本の画像 | `apps/shokunin/design/` |
| Netlify に載せるファイル | `apps/shokunin/netlify-upload.zip`（pwa フォルダの中身） |
| テスト用URL | https://claude.ai/artifact/M58TT4WCJmE1RzgRXrhUG3 （prototype/index.html を同じURLで更新する） |

## prototype の作り方
pwa との違いは3か所だけ（manifest とアイコンの meta、header 上の余白、service worker の登録）。このフォルダの `proto.diff` を当てて作る。

```
cp apps/shokunin/pwa/index.html <作業用フォルダ>/p.html
patch -s <作業用フォルダ>/p.html .claude/skills/shokunin-app/proto.diff
cp <作業用フォルダ>/p.html apps/shokunin/prototype/index.html
diff apps/shokunin/prototype/index.html apps/shokunin/pwa/index.html | grep -c '^[<>]'   # 12 ならOK
```

## 仕上げ（変更1回ごと）
1. JS の文法チェック（`<script>` の中身を取り出して `node --check`）
2. 動作確認：Playwright で iPhone 13 の大きさ、`file://` で開く（ローカルのサーバーは立てない）
   - 足した機能の流れ／横にはみ出さない／押せるものの大きさ／画面のエラーなし
   - 前の版で保存したデータが開ける（前の版は `git show <commit>:apps/shokunin/pwa/index.html` で取り出す）
3. `sw.js` の VERSION を上げる → prototype を作り直す → 2つの README に追記
4. zip を作り直す：`apps/shokunin/netlify-upload.zip`、`deliverables/職人向けアプリ一式.zip`、`deliverables/すべてまとめ.zip`
5. commit して push
6. テスト用URLを更新し、netlify-upload.zip を本人に送る
7. 本人への報告：変更点・確認した結果・確かめられなかったこと（短く）

## 気をつけること
- `deliverables/すべてまとめ.zip` には COMPANY.md（目標・地元）が入る。ほかの人に渡さない
- 本人の見積書PDF（会社名・人名・現場名入り）はアプリにもリポジトリにも入れない。書式だけ使う
- テスト用URLの画面では、ファイルの保存（CSV・バックアップ・PDF）は動かない
