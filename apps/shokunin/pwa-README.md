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
- 今は案A（「出」の字）。候補は `icon-candidates/`。変えるときは `pwa/icons/` の3つの画像を差し替える
