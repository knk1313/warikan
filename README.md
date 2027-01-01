# warikan

旅行や飲み会の支払いを全員で入力し、誰が誰にいくら送れば終わるかを計算するWebアプリです。全員で共通のIDとパスワード（Basic認証）でログインして使います。イベントの「招待文をコピー」を押すと、URL、ID、パスワードが入った文をコピーできます。

## 公開する

Cloudflareのアカウント（無料プランで可）とNode.jsを用意し、次を実行します。初回はブラウザーでログインを求められます。

```sh
npm install
npm run deploy
npx wrangler secret put BASIC_USER
npx wrangler secret put BASIC_PASS
```

`BASIC_USER`はログインのID、`BASIC_PASS`はパスワードです。両方を設定するまで、アプリは開けません。値はリポジトリに書かないでください。

最後に表示される `https://warikan.〇〇.workers.dev` がアプリのURLです。

## 手元で動かす

`.dev.vars.example`を`.dev.vars`という名前でコピーし、手元用のIDとパスワードを書いてから実行します。

```sh
npm run dev
npm test
```

## 計算のルール

- 均等割りの1円単位の端数は、払った人が負担します。
- ユーロとドルは、イベントごとのレートで円に直します。レートを変えると、登録済みの支払いも計算し直します。
- 送金の回数は、メンバーの貸し借りが14人以下なら最小になります。

## 注意

URLとログイン情報を知っている人は全員、記録を編集・削除できます。口座番号などは書かないでください。

## 構成

| ファイル | 役割 |
| --- | --- |
| `app.html` | 画面と計算。直すときはここを編集します |
| `build.mjs` | `app.html` から `public/index.html` を作ります |
| `src/worker.js` | 保存用のAPI。イベントごとにDurable Objectを1つ使います |
| `src/auth.js` | Basic認証 |
| `test/` | 計算、認証、画面の操作のテスト |
