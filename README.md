# ASMRサーチ

YouTube・DLsite・Ci-en などの ASMR 作品を、タグで分類してサムネイル付きのカードで一覧できる、自分専用のコレクション帳（PWA）。

- 公開先：GitHub Pages（`https://<ユーザー名>.github.io/asmr-search/`）
- データ：端末内の IndexedDB だけに保存（サーバーには送らない）

## 開発

```bash
npm install      # 依存パッケージのインストール
npm run dev      # 開発サーバー（http://localhost:5173/asmr-search/）
npm test         # 単体テスト（Vitest）
npm run build    # 本番ビルド（dist/）
npm run preview  # ビルド結果の確認（Service Worker も動く）
```

## 公開

`main` ブランチに push すると、GitHub Actions（`.github/workflows/deploy.yml`）がテスト・ビルドして GitHub Pages に公開する。

初回のみ、GitHub のリポジトリ画面で **Settings → Pages → Build and deployment → Source** を **GitHub Actions** にする。

## 構成

| パス | 内容 |
|---|---|
| `src/domain/` | URL解析・並び順・外部で開く・画像・バックアップなどのロジック |
| `src/db/` | Dexie（IndexedDB）の定義 |
| `src/pages/` | 画面（一覧・作品登録/編集・タグ・設定・実機検証） |
| `src/components/` | 部品（タブバー・カード・タグチップなど） |
| `tests/` | 単体テスト |
| `scripts/` | アイコン生成など |
