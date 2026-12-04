# Next Blog

プログラミング3 第6〜7回の学習用 Next.js ブログ。記事一覧・詳細・About と microCMS 連携を実装しています。microCMS 未設定時はサンプル記事を表示します。

## 起動

```bash
npm install
npm run dev
```

http://localhost:3000 を開きます。`npm run lint` と `npm run build` で検証できます。

## microCMS の設定

microCMS に `posts` API を作成し、`title`（テキスト）、`content`（リッチエディタ）、`categories`（カテゴリの複数参照）、`coverImage`（画像）を用意して記事を公開します。カテゴリと画像は任意です。`.env.example` を `.env.local` にコピーし、サービス ID を含むエンドポイントと読み取り専用 API キーを設定して開発サーバーを再起動してください。キーはサーバー側だけで使用し、Git に追加しないでください。

`.env.local` 未設定時のサンプルは実際の microCMS 接続を意味しません。設定後は一覧と詳細を両方確認してください。
