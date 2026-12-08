# 開発中の決定事項・検証結果

設計書（要件定義書・基本設計書 v1.0）からの変更点と、実機検証（第11章）の結果を記録する。

## 実機検証の結果（iPhone 14 / iOS 27.2.1、ホーム画面から起動）

| ID | 内容 | 結果 |
|---|---|---|
| V-01 | DLsite Sound で作品を直接開けるか | **できない**。`dlsitesound://` でアプリは起動するが、作品番号を渡す形式（`work/` `product/` `play/` `?workno=` など10通り）はすべてホーム画面が開くだけ。`play.dlsite.com` の URL でもアプリは開かず、ブラウザが開く（ユニバーサルリンク非対応） |
| V-02 | YouTube アプリに切り替わるか | **できる**。`youtube://` 系のスキーム4種類、`https://www.youtube.com/watch?v=ID`、`https://youtu.be/ID` のどれでもアプリが開く。確認ダイアログは出ない |
| V-03 | YouTube サムネイルを Blob で保存できるか | **できる**（`i.ytimg.com` は CORS 許可。480×360、約15KB） |
| V-04 | 写真を Canvas で縮小できるか | **できる**（PNG 1170×2532 / 415KB → JPEG 370×800 / 26KB、90ms）。その後ユーザーが実機で確認済み |
| V-05 | `navigator.share` で「ファイルに保存」できるか | **できる** |
| その他 | `navigator.storage.persist()` | 初回は未許可、のちに「許可済み」になった |

## 設計からの変更

| No | 対象 | 変更前 | 変更後 | 理由 |
|---|---|---|---|---|
| C-01 | 8.4 YouTube を開く | URL スキームで開き、1.5秒で切り替わらなければ https を開く | `https://www.youtube.com/watch?v=ID` を `window.open` で開くだけ | V-02 で https でもアプリが開くと確認。スキーム方式は切り替えが遅れるとアプリとブラウザが二重に開くため。ユーザー了承済み（2026-12-08） |
| C-02 | 8.4 / D-12 DLsite を開く | DLsite Sound で開く。だめなら Safari で作品ページ | 作品番号があれば DLsite Play（`https://play.dlsite.com/work/RJ…`）を開く。なければ登録した URL を開く | V-01 で DLsite Sound の作品を直接開く手段がないと確認。作品ページ（A）・DLsite Play（B）・アプリのホーム（C）を比較し、ユーザーが B を選択（2026-12-08） |
| C-03 | 8.4 DLsite の作品番号の取り出し | パス中の `product_id/` の後ろ | 上記に加え、`play.dlsite.com/work/RJ…` 形式の URL からも取り出す | C-02 で DLsite Play の URL を貼って登録する場合に備えるため |
| C-04 | 8.2(2) URL 入力 | URL を貼る | 前後に文字が付いていても、最初の http(s) URL を取り出す | アプリの「共有」でコピーすると、タイトルと URL が一緒になることがあるため |
