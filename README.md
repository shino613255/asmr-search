# ASMRサーチ

YouTube・DLsite・Ci-en などの ASMR 作品を、タグで分類してサムネイル付きのカードで一覧できる、自分専用のコレクション帳（PWA）。

- 公開先：https://shino613255.github.io/asmr-search/
- データ：端末内の IndexedDB だけに保存（サーバーには送らない）
- 設計：要件定義書・基本設計書 v1.0。設計からの変更と実機検証の結果は [docs/decisions.md](docs/decisions.md)

## 使い方（iPhone）

1. Safari で公開先を開き、「…」→「共有」→「ホーム画面に追加」
2. ホーム画面の「ASMRサーチ」から起動する
3. 作品の登録：YouTube などの「共有」→「コピー」→ ASMRサーチの「＋」→「貼り付け」→ タグを選んで「保存」
4. 定期的に「設定」→「バックアップを書き出す」で iCloud Drive などに保存する

## 開発

```bash
npm install      # 依存パッケージのインストール
npm run dev      # 開発サーバー（http://localhost:5173/asmr-search/）
npm test         # 単体テスト（Vitest）
npm run lint     # 静的チェック（oxlint）
npm run build    # 本番ビルド（dist/）
npm run preview  # ビルド結果の確認（Service Worker も動く）
```

## 公開

`main` ブランチに push すると、GitHub Actions（`.github/workflows/deploy.yml`）がテスト・ビルドして GitHub Pages に公開する。
利用中のアプリは、次に開いたときに「新しいバージョンがあります」と表示され、「更新」で反映される。
公開したら `package.json` の `version` を上げる（設定画面に表示され、更新できたかの確認に使う）。

## 構成

| パス | 内容 |
|---|---|
| `src/domain/` | URL解析・並び順・外部で開く・画像・バックアップ・よみがな・色・催促のロジック |
| `src/db/` | Dexie（IndexedDB）の定義、作品・タグの読み書き、画面用のフック |
| `src/state/` | 絞り込みの状態（アプリを開いている間だけ保持） |
| `src/pages/` | 画面（一覧・作品登録/編集・タグ・設定） |
| `src/components/` | 部品（カード・タグチップ・絞り込みバー・タグ編集ダイアログなど） |
| `tests/` | 単体テスト |
| `docs/` | 設計からの変更・実機検証の記録 |
| `scripts/` | アイコン生成 |
