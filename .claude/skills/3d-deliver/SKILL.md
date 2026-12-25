---
name: 3d-deliver
description: 3D街歩きの納品。README・HANDOFF・相談メモの更新、保存、zip、3Dウォークと「MUSEへ投げる」ページの更新、報告まで。作業が一区切りした時に使う。
---
1. 納品前の確認を `3d-check` の表で通す。
2. 書類：README は変えた機能の節だけ。HANDOFF は「作ったもの」の先頭、「確認したこと」を今回の結果に入れ替え、前の回の分は `確認の記録.md` の先頭へ移す。決定や事実は `company/3D街歩き_経緯.md` に1行。
3. `muse/相談メモ.md` を今の状態に直し `python3 muse/build.py`。
4. 見せる写真は `shots/` に続き番号で置く。
5. 保存して、決められた作業ブランチへ送る。プルリクエストは頼まれた時だけ。
6. `bash tests/zip.sh 名前` で zip を作る（中身の検査つき。「検査 合格」が出た時だけ渡す）。
7. ページの更新（publish_files）。まず get_artifact で今の版を確かめ、変えたファイルだけ送る。
   - 3Dウォーク：`2dbec459-efc0-409b-99e8-9f6dd4ce8c52`、題名「アリスガーデン〜流川 3Dウォーク」、shared_live は public
   - MUSEへ投げる：`8f883880-80da-4d3a-95aa-fd286bb29e64`、`muse/page/index.html` だけ
8. zip、README、HANDOFF、写真を送り、報告する。3Dウォーク https://claude.ai/artifact/6edbg4gQ8QtJEnARhbUc7s 、最後に MUSEへ投げる https://claude.ai/artifact/JizPiqcWkS9GsaBGiNCXHd 。
