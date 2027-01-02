# 進化の記録

## 2027年1月2日（1回目）

### 判定
| 候補 | 判定 | 費用・登録 | 外へ送る情報 | 権限 |
|---|---|---|---|---|
| markitdown 0.1.10（Microsoft、MIT） | 条件つき | 無料・不要 | 手元のファイルの変換では送らない（説明と依存関係からの判断。通信の監視はしていない）。画像の説明・音声の文字起こしは外部サービスを使う | ファイルの読み取り |
| defuddle 0.19.13（MIT） | 条件つき | 無料・不要 | URLを渡すとそのページへ接続する。手元のHTMLなら接続は不要 | ファイルの読み取り |
| threejs-performance（CloudAI-X、MIT） | 採用 | 無料・不要 | なし（文章だけ） | なし |
| MCP for Blender（旧 blender-mcp） | 保留（承認が要る） | 本体は無料。外部の3D生成は各社の鍵が要る | 初期設定で匿名の利用記録を送る（DISABLE_TELEMETRY=true で停止と説明にある） | PCのBlenderで任意のPythonを実行。接続口に認証なし |

### 試した結果
- markitdown：架空の見積書で確認。Word は表が正しく出た。Excel は計算済みの値があれば合計も出るが、未計算の数式は NaN。PDF は「数量 単位」「単価 金額」の列がくっついた。
- defuddle：Node.js の解説ページで 76,684 → 4,501 バイト（markitdown は 13,782）。RubyGems のページで 74,179 → 1,159 バイト（markitdown は 4,976）。ただし RubyGems ではダウンロード数が消えた。軽いページ（three.js の説明）では 7,067 → 6,406 でほぼ差がない。日本語ページでは未確認。
- threejs-performance：全文を読み、隠し文字・実行ファイルなし。記述9項目を three.js r188 のコードと照合し、すべて一致。本人の3D作品での効果は未確認。作品側の three.js の版も未確認。

### 既知の脆弱性（2027年1月2日）
- defuddle：依存部品 domutils に重大度 high の報告。極端に深いHTMLで処理が重くなる・止まる種類。修正版なし（npm の案は古い 0.12.0 へ戻すこと）。信頼できるページに限る。
- markitdown[pdf]：依存部品 pillow 13.0.0 に CVE-2026-137940。修正版の表示なし、内容は未確認。出どころの分からないPDFには使わない。

### 入れる手順・戻し方
- markitdown：`python3 -m venv .venv-mkd && .venv-mkd/bin/pip install 'markitdown[pdf,docx,xlsx]==0.1.10'`。戻すときは .venv-mkd を消す。約300MB。
- defuddle：別フォルダで `npm install --ignore-scripts defuddle@0.19.13`。戻すときはフォルダを消す。約16MB。
- threejs-performance：`.claude/skills/threejs-performance/` に置いた（SKILL.md の SHA-256 先頭16桁 c94db604182f127d）。戻すときはフォルダを消す。

### 次の候補（未監査）
- 同じ配布元の threejs-lighting（パース・店内の光）、threejs-asset-pipeline（3Dデータの軽量化）

### 未確認
- Muse の公式説明、スキルの書き方（Claude 公式ブログ）、危険なスキルの割合（Snyk、arXiv）。通信制限で本文を読めず、検索結果の要約しか見ていない。
