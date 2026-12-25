# OJapp Blog Kit Commerce v0.1.0

**商品を売る場所はそのままに、商品を知ってもらう場所を自分で作る。**

OJapp Blog Kit Commerceは、オンラインショップの商品情報をもとに、ブランドサイト・商品カタログ・ブログを生成する静的サイトジェネレーターです。

現在はBASEに対応しています。ショップの商品登録・在庫管理・決済はBASEに任せ、商品の紹介や検索からの集客、ブログによる情報発信は自分のサイトで行えます。

BASEのデザインを変更したり、ショップを移転したりする必要はありません。

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/ojach/blogkit-commerce)

- **[デモサイト — JACH](https://blogkit.ojapp.app/jach/)**
- **[Commerce Importer — BASE CSVを変換する](https://blogkit.ojapp.app/commerce-importer)**
- [OJapp Blog Kit 公式サイト](https://blogkit.ojapp.app/)

## 主な機能

- ブランドトップページ（ヒーロー画像・ロゴ・ブランドカラーを設定）
- 商品一覧・商品検索
- 商品ごとの詳細ページ・画像ギャラリー
- BASEの商品ページへの購入導線
- Markdownによるブログ・固定ページの作成
- 記事内への商品カードの埋め込み
- 商品・記事のメタ情報、OGP、XMLサイトマップの生成
- スマートフォン対応

公開されるサイトはHTML・CSS・JavaScriptで構成されます。動作に専用のCMSやデータベースは必要ありません。

## 導入方法

### 1. 自分のリポジトリを作成する

上の **Deploy to Cloudflare** ボタンからデプロイを開始できます。GitHubとCloudflareのアカウントが必要です。

手動で導入する場合は、このリポジトリの **Use this template** から自分のGitHubリポジトリを作成してください。

Cloudflareでビルド設定を求められた場合は、以下を指定してください。

| 項目 | 設定 |
| --- | --- |
| ビルドコマンド | `npm run build` |
| デプロイコマンド | `npx wrangler deploy` |
| 静的ファイルの出力先 | `dist`（wrangler.jsoncで指定済み） |

### 2. BASEの商品データを取得する

現在の標準的な取り込み方法はCSVです。APIトークンは必要ありません。

1. BASEのショップ管理画面で「CSV商品管理 App」を開きます。
2. 「商品情報の出力」で、説明・価格・在庫数・公開状態・種類在庫数・画像を選択します。表示順も必要に応じて選択してください。
3. 「登録済み商品の情報を編集するためのCSVファイル」を選択し、CSVをダウンロードします。
4. [Commerce Importer](https://blogkit.ojapp.app/commerce-importer) を開き、CSVファイルと自分のBASEショップのURLを入力します。
5. 変換結果を確認して `products.json` をダウンロードします。
6. リポジトリ直下の `products.json` を上書きします。

CSVからの商品情報の変換はブラウザ内で行われます。商品データを取り込むまでは、商品一覧は空の状態です。

### 3. サイトの情報を設定する

リポジトリ直下の `site.json` を編集してください。

```json
{
  "title": "My Shop",
  "description": "ショップの紹介文",
  "url": "https://example.com/",
  "author": "ショップ名",
  "brand_color": "#654936",
  "icon": "/images/icon.webp",
  "author_image": "",
  "language": "ja-JP",
  "features": {
    "article_summary": true,
    "article_pwa_icons": false
  },
  "commerce": {
    "headline": "My Shop",
    "description": "ブランドの紹介文",
    "hero_image": "/images/hero.webp"
  }
}
```

- `url` は必ず実際の公開URLに変更してください。
- ロゴやヒーロー画像は `public/images/` に配置します。
- `icon` が空欄の場合、ヘッダーにはサイト名のみ表示されます。
- ヒーロー画像が未指定の場合は、画像のある最初の商品が使用されます。商品画像もなければ画像は表示されません。
- その他の設定は `site.settings.example.json` を参考にしてください。

### 4. 公開する

編集したファイルをGitHubへ反映し、Cloudflareでビルド・デプロイします。Git連携を設定している場合は、その設定に応じて変更時に再デプロイされます。

公開したサイトで商品、画像、購入リンク、URLを確認してください。

## 商品情報の更新

BASEで商品を追加・変更したときは、再度CSVを出力し、Commerce Importerで変換した `products.json` を上書きして再ビルドしてください。

価格・在庫などは取得時点の情報です。リアルタイムには同期されません。最新の価格・在庫・購入条件はBASE側が正となります。

商品情報を直接JSONで編集することもできますが、再取り込み時に上書きされるため、独自の紹介文はブログ記事などに残すことをおすすめします。

## ブログを書く

記事本文は `content/` にMarkdownファイルとして保存し、タイトルやパーマリンクなどは `articles.json` で管理できます。

例えば、`content/about-my-product.md` を作り、`articles.json` に次の情報を設定します。

```json
{
  "about-my-product": {
    "title": "商品の制作について",
    "permalink": "about-my-product",
    "excerpt": "素材選びから仕上げまでの制作工程を紹介します。",
    "category": "制作の記録"
  }
}
```

記事内に以下のように単独行で記述すると、該当商品のカードが表示されます。

```md
[[product:base-12345678]]
```

`base-12345678` は例です。`products.json` にある実際の商品IDに置き換えてください。

固定ページは `pages/` と `pages.json` で管理します。

## サイト構成

| URL | 内容 |
| --- | --- |
| `/` | ブランドトップ |
| `/products/` | 商品一覧・検索 |
| `/products/base-商品ID/` | 商品詳細 |
| `/blog/` | ブログ一覧 |
| `/all-pages/` | HTMLサイトマップ |
| `/sitemap.xml` | XMLサイトマップ |

## ファイル構成

```text
blogkit-commerce/
├── site.json           # サイト設定
├── products.json       # 商品データ
├── articles.json       # 記事のメタ情報
├── pages.json          # 固定ページのメタ情報
├── hubs.json           # 記事のハブ設定（任意）
├── content/            # ブログ本文（Markdown）
├── pages/              # 固定ページ（Markdown）
├── public/             # 画像・CSS・JavaScript
├── scripts/            # ビルド処理
├── templates/          # HTMLテンプレート
├── import-base.mjs     # BASE API取り込みツール
└── wrangler.jsonc      # Cloudflare設定
```

`dist/` はビルド時に生成されるため、通常は直接編集しません。

## ローカルで確認する

Node.jsが必要です（リポジトリのGitHub ActionsではNode.js 22を使用しています）。

```sh
git clone https://github.com/ojach/blogkit-commerce.git
cd blogkit-commerce
npm install
npm run build
npx serve dist
```

デフォルトの `https://example.com/` など、ルートパスのURL設定で確認できます。サブディレクトリのURLを設定した場合は、生成されたファイルをそのパスに合わせて配信してください。

## BASE APIによる取り込み（上級者向け・暫定対応）

同梱の `import-base.mjs` では、BASE API v2のパーソナルアクセストークン（PAT）を使って公開中の通常商品を取得できます。

初回取り込みの前には、配布時の空の `products.json` を削除してください。同じショップのAPI取り込み済みデータを更新するときは `--refresh` を使用します。

Windows PowerShellでの実行例：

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

トークンをリポジトリへ保存しないでください。APIの利用条件や有効期限はBASE側で確認してください。別ショップへの切り替え時には既存のJSONをバックアップしてから取り込んでください。OAuthによる連携には現在対応していません。

## 注意事項

- Blog Kit Commerce自体は決済・注文・在庫管理を行いません。
- BASEから取り込んだ画像はBASEのCDNを参照します。画像をローカルへ保存する機能ではありません。
- CSVの文字コードによっては、一部の文字が置き換わることがあります。取り込み後に内容を確認してください。
- 配布用テンプレートにはデモショップの商品や記事は含まれていません。
- SEOに必要な構造を生成しますが、検索順位や集客を保証するものではありません。
- 本プロジェクトはBASEの公式サービスではありません。

## OJapp Blog Kitについて

OJapp Blog Kit Commerceは、通常版のOJapp Blog Kitをベースにした独立プロジェクトです。

商品の販売は既存のショップに任せながら、商品の背景、制作工程、使い方、ブランドの考え方を自分のサイトに積み上げていくために設計されています。

[OJapp Blog Kit](https://blogkit.ojapp.app/)

## License

MIT License
