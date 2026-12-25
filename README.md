# OJapp Blog Kit Commerce — v0.1

通常版Blog Kitとは独立した実証用派生版。BASEの商品データを静的なサイトに変換し、購入手続きはBASEに任せます。

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/ojach/blogkit-commerce)

[View Live Demo](https://blogkit.ojapp.app/jach/)

## ローカルテスト

Node.js 20以上で、展開したフォルダ内から実行します。

```sh
npm install
npm run build
npx serve dist
```

`dist/` が生成されます。JACHの実商品12件をテスト用に同梱しています。公開前に必ず `site.json` のURL（現在は example.com）を自分の公開先に変更し、商品情報、記事、デザインを確認してください。

- `/` ブランドトップ（site.jsonのcommerce.headline、description、hero_imageで設定。画像未指定なら最初の商品画像）
- `/products/` 商品一覧と商品検索
- `/products/base-商品ID/` 商品詳細とBASEへのリンク
- `/blog/` 記事一覧
- 記事中で `[[product:base-106048551]]` を単独行に記述すると商品カード
- sitemap.xmlに商品URLを含む。商品OGPには商品画像を使用。

## 商品取り込み・更新

同梱の import-base.mjs はBASE API v2のPATを使う暫定版。公開中の通常商品を取得します。PowerShellで:

```powershell
$secret = Read-Host "BASE API Token" -AsSecureString
$env:BASE_API_TOKEN = [System.Net.NetworkCredential]::new("", $secret).Password
try {
    node .\import-base.mjs --refresh
} finally {
    Remove-Item Env:BASE_API_TOKEN -ErrorAction SilentlyContinue
    Remove-Variable secret -ErrorAction SilentlyContinue
}
npm run build
```

別ショップへ切り替える場合は既存 products.json を別名で保管してからインポートし直してください。トークンはリポジトリへ保存しないこと。API失敗時は既存JSONを保持します。

商品価格・在庫は取得時点の表示です。購入条件はBASEで確認してください。画像はBASE CDNから参照し、この段階ではローカルに保存していません。API取得データと独自解説の分離・OAuth・テーマの詳細なカスタマイズは後続の検討事項です。商品データを手動編集するとインポート時に置き換わります。

元のBlog KitのMarkdown/JSON/テーマ機能は維持し、元のサンプル記事・説明書は examples/original-blog/ に退避しています。通常版の配布ZIPやリポジトリには変更していません。
