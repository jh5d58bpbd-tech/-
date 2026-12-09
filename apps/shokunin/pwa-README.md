# アプリ版（PWA）を Netlify に載せる手順

`pwa/` フォルダが、そのままアプリになります。`netlify-upload.zip` は同じ中身を1つにまとめたものです。

## 載せ方（パソコンで5分）
1. https://app.netlify.com/ で無料アカウントを作る
2. https://app.netlify.com/drop を開く
3. `netlify-upload.zip`（または `pwa` フォルダ）を画面にドラッグする
4. 出てきたURL（https://〇〇.netlify.app）をスマホで開く
5. ホーム画面に追加する
   - iPhone：Safari で開く → 共有ボタン → 「ホーム画面に追加」
   - Android：Chrome で開く → メニュー → 「ホーム画面に追加」（または「アプリをインストール」）

## 中身を直したとき
- `sw.js` の `VERSION` を1つ上げてから、もう一度アップロードする（Netlify のサイト画面の「Deploys」に zip をドラッグ）
- 上げ忘れると、スマホに古い画面が残ることがある

## アイコン
- 今は案C（「正」の字）。候補は `icon-candidates/`。変えるときは `pwa/icons/` の3つの画像を差し替える

## 変更点（2026年12月9日・VERSION v3）
- 現場ごとの単価、経費タブ、確定申告の準備用CSV、初回は空の状態で始まる、を追加（詳しくは prototype/README.md）
- 既に載せている場合は、新しい netlify-upload.zip を Netlify のサイト画面の「Deploys」にドラッグして入れ替える
- 将来対応：領収書の写真添付

## 変更点（2026年12月9日・VERSION v4・Phase 1）
- 昨日と同じ、カレンダー表示、元請別の年間集計、請求書を送る導線を追加（詳しくは prototype/README.md）

## 変更点（2026年12月9日・VERSION v5・Phase 2）
- ダッシュボード、現場メモ（地図・電話）、現場と元請の編集、現場ごとの収支、週まとめ入力、残業を追加（詳しくは prototype/README.md）

## 変更点（2026年12月9日・VERSION v6）
- 出面の記録で、現場を新しく入力するか、保存済みから選べるようにした（詳しくは prototype/README.md）

## 変更点（2026年12月9日・VERSION v7）
- デザインをかわいくした（詳しくは prototype/README.md）。アプリの色（上の帯・起動画面）も黄色とクリームに

## 変更点（2026年12月9日・VERSION v8・シンプル化）
- 初回の3ステップ案内、記録画面を最小に（下に固定の記録ボタン・取り消し）、集計の大きな数字3つ、未請求から請求書へ直接、設定の「詳しく設定する」（詳しくは prototype/README.md）
- 載せている場合は、新しい netlify-upload.zip を Netlify のサイト画面の「Deploys」にドラッグして入れ替える

## 変更点（2026年12月9日・VERSION v9）
- キャラクターを赤い鯉に変えた（詳しくは prototype/README.md）

## 変更点（2026年12月9日・VERSION v10）
- キャラクターの目をキラキラにした

## 変更点（2026年12月9日・VERSION v11）
- マスコット「恋太郎」の置き場所を作った（初回案内・空の画面・未請求のアラート・請求書タブ）。詳しくは prototype/README.md

## 変更点（2026年12月9日・VERSION v12）
- 恋太郎の表情（寝ている・困っている・請求書を持つ）を入れた。詳しくは prototype/README.md

## 変更点（2026年12月9日・VERSION v13）
- 請求書を本人の見積書と同じ書式にした。詳しくは prototype/README.md
