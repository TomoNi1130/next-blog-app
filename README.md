# Next Blog

プログラミング3の学習用 Next.js ブログです。SQLite と Prisma を使い、記事・カテゴリの一覧表示、作成、編集、削除を実装しています。管理画面は `/admin/posts` と `/admin/categories` から開けます。

## 起動

```bash
npm install
npm run dev
```

http://localhost:3000 を開きます。`npm run lint` と `npm run build` で検証できます。

## データベース

開発用の SQLite データベースは `dev.db` です。接続先は `.env` の `DATABASE_URL` で設定します。初期データの作成は `npx prisma db seed` で行えます。シードは既存の記事・カテゴリを置き換えるため、必要なデータがある場合は先にバックアップしてください。

記事本文は HTML として保存され、詳細ページでは許可した要素だけを表示します。認証機能はまだ含まれていません。
