# 環境構築・開発環境

## 前提

- Bun **1.4.5**（`packageManager` の指定）。CI・Dev Containerと同じ版を使用します。
- Node.js **22.23.4**。Astro 7.4.13は22.23.4以上を要求します。StorybookなどNode.jsを使用するツールも、CI・Dev Containerと同じ版で実行します。
- Git。GitHub上でIssue・PRを操作する開発者はGitHub CLIも用意します。
- React・Vueは使う入口に対応するものを利用側へ導入します。開発リポジトリには見本・テスト用の依存が含まれています。

## リポジトリの取得

```sh
git clone https://github.com/HikariTakahashi/tokiwagi-ui.git
cd tokiwagi-ui
```

## Dev Containerで環境を構築する

VS CodeのDev Containersを使うと、Node.js・Bun・依存関係・開発用拡張をコンテナ内に自動で用意できます。既存CIと同じUbuntu 24.04・Node.js 22.23.4・Bun 1.4.5を使います。ホスト側へのNode.js・Bunのインストールは不要です。

### 初回の起動

1. [Docker Desktop](https://www.docker.com/products/docker-desktop/)をインストールして起動します。LinuxではDocker Engineも利用できます。
2. [VS Code](https://code.visualstudio.com/)と[Dev Containers拡張](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers)をインストールします。
3. 取得した`tokiwagi-ui`フォルダー自体をVS Codeで開きます。`tokiwa-calendar`などの親フォルダーを開いている場合は、先に`tokiwagi-ui`を開き直してください。
4. コマンドパレットから`Dev Containers: Reopen in Container`を実行します。初回はイメージとツールの取得にネットワーク接続と時間が必要です。
5. コンテナの作成と`bun install --frozen-lockfile`が完了したら、VS Codeのターミナルで確認・起動します。

```sh
node --version   # v22.23.4
bun --version    # 1.4.5
bun run dev:all
```

ブラウザで[Astro LP](http://localhost:4321/)と[Storybook](http://localhost:6006/)を開きます。VS Codeが2つのポートを転送します。開発サーバーは転送先に合わせてIPv4ループバックの`127.0.0.1`で待ち受けます。`localhost`を待ち受け先に指定すると、環境によってIPv6の`::1`だけで待ち受け、IPv4宛の転送が接続できない場合があるためです。LPのStorybookリンクに合わせてローカル側も6006番を使います。4321番・6006番を別のプロセスが使用している場合は、先にそのプロセスを停止してください。

Astro・Tailwind CSS・MDX・Bunの拡張をコンテナ側に自動導入します。開発サーバーは自動起動しないため、作業開始時に`bun run dev:all`を実行し、終了時に`Ctrl+C`で停止します。バックエンド・DB・アプリ用環境変数の準備は不要です。

### ブラウザの読み込みが終わらない場合

1. URLが`http://localhost:4321/`・`http://localhost:6006/`になっていることを確認します。`http:localhost:4321`ではなく、`http://`を含めて入力してください。
2. VS Codeの「ポート」タブで4321番・6006番が転送され、ローカル側も同じポート番号になっていることを確認します。
3. コンテナ内のターミナルで接続を確認します。

   ```sh
   ss -lnt
   curl --max-time 10 -I http://127.0.0.1:4321/
   curl --max-time 10 -I http://127.0.0.1:6006/
   ```

   待ち受け先は`127.0.0.1:4321`・`127.0.0.1:6006`です。`[::1]`だけの場合は、`astro.config.mjs`の`server.host`と`package.json`の`storybook`の`--host`を`127.0.0.1`に揃え、`Ctrl+C`で停止してから`bun run dev:all`を再実行します。この2ファイルだけの変更ではコンテナの再構築は不要です。
4. コンテナ内で応答してもブラウザで開けない場合は、「ポート」タブで対象ポートの転送を停止してから再転送し、ブラウザを再読み込みします。

### 検証

コンテナ内のターミナルで既存CIと同じコマンドを実行できます。

```sh
bun run check
bun test
bun run check:react-compat
bun run build
bun run build:storybook
```

React互換性チェックでは一時環境へ依存関係を取得するため、ネットワーク接続が必要です。各チェックの対象は[Testing](Testing)を参照してください。

### 更新・再構築

- ソースはホスト側のフォルダーを共有します。コンテナ内の編集も通常どおりホスト側へ保存されます。
- `node_modules`はコンテナ専用の名前付きボリュームに保存します。ホスト側の依存関係とは共有せず、コンテナの再構築後も保持します。コンテナ環境の削除時にこのボリュームも削除した場合は、次回の作成時に再導入されます。
- 依存関係を更新した場合や、別ブランチへの切り替えで`bun.lock`が変わった場合は、コンテナ内で`bun install --frozen-lockfile`を実行してください。作成時の自動導入は、単なる再接続やブランチ切り替えでは実行されません。
- `.devcontainer/Dockerfile`・`devcontainer.json`を変更したら、コマンドパレットから`Dev Containers: Rebuild Container`を実行します。Node.jsやBunの固定版を変更した場合は、再構築したコンテナで`node --version`や`bun --version`を実行し、指定と一致することを確認してください。ツールの手動インストールは再構築で失われるため、継続して使うものは設定ファイルへ追加してください。
- Node.js・Bunを更新するときは、Dev Container設定・`package.json`の`packageManager`・CI設定・本ページの対応するバージョンを一緒に確認して更新します。
- Node.jsの導入に使うDev Container Featureは、`devcontainer-lock.json`で取得元を固定しています。Featureを更新する場合は、このロックファイルも更新して再構築してください。

設定は[devcontainer.json](https://github.com/HikariTakahashi/tokiwagi-ui/blob/main/.devcontainer/devcontainer.json)と[Dockerfile](https://github.com/HikariTakahashi/tokiwagi-ui/blob/main/.devcontainer/Dockerfile)、Featureの固定情報は[devcontainer-lock.json](https://github.com/HikariTakahashi/tokiwagi-ui/blob/main/.devcontainer/devcontainer-lock.json)に置きます。Dev Containersの詳細は[公式ガイド](https://code.visualstudio.com/docs/devcontainers/containers)を参照してください。

## 依存関係

```sh
bun install --frozen-lockfile
```

`bun.lock` を基準にします。既存の `package-lock.json` は今回変更しません。開発時はBunを使い、インストールのためだけにロックファイルを更新しないでください。

## 環境変数

現在のソース・設定には、起動に必要なアプリ用環境変数や `.env` の指定はありません。バックエンドや認証用の設定は不要です。`.env`・`.env.*` はGitの除外対象で、`.env.example` のみ例外です。将来必要になった場合はダミー値で例示し、秘密情報をコミットしないでください。

## 開発サーバー

取得・依存導入済みの `tokiwagi-ui` ディレクトリで実行します。

```sh
bun run dev:all    # Astro LP: http://localhost:4321 / Storybook: http://localhost:6006
bun run dev        # Astro LP: http://localhost:4321
bun run storybook  # Storybook: http://localhost:6006
```

`bun run dev:all` で2つのサーバーを同時に起動できます。個別に起動する場合は `dev` または `storybook` を使います。LP の Storybook リンクは Storybook サーバーを起動すると開けます。


## 静的ビルドとプレビュー

```sh
bun run build            # dist/
bun run preview          # Astroビルドのプレビュー。URLは起動ログを参照
bun run build:storybook  # storybook-static/
```

ローカル用のビルドでは、LPから `http://localhost:6006/` のStorybookにリンクします。作業前に停止していたサーバーを検証用に起動した場合は、確認後に停止してください。

### GitHub Pagesでの公開

- [ランディングページ](https://hikaritakahashi.github.io/tokiwagi-ui/)
- [Storybook](https://hikaritakahashi.github.io/tokiwagi-ui/storybook/)

初回公開時に、リポジトリの **Settings → Pages** で **Source** に **GitHub Actions** を選択します。`main` が更新されると、**Publish GitHub Pages** が同じコミットから両方をビルドし、Astro の公開ルートと、その配下の `storybook/` に配置します。ビルド時の `PUBLIC_TOKIWAGI_SITE_URL` には Pages から取得した公開 URL が入り、Astro のベースパスと相互リンクに使われます。

失敗時は **Actions → Publish GitHub Pages** で **build** と **deploy** のログを確認します。手動で公開する場合は、同じ画面の **Run workflow** で `main` を指定します。初回はログアウトしたブラウザーで両方の URL を開き、相互リンク、Storybook の作例表示と SVG のダウンロードを確認します。[公開ワークフロー](https://github.com/HikariTakahashi/tokiwagi-ui/actions/workflows/publish-pages.yml)

## ディレクトリ構成

| パス | 内容 |
| --- | --- |
| `.devcontainer/` | VS Code Dev Containerの開発環境設定 |
| `src/react/`・`src/vue/`・`src/astro/` | フレームワーク別の実装・入口・テスト |
| `src/lib/` | SVG変換・カタログ・トークン解析などの共通処理 |
| `icons/<公開名>/` | 汎用SVG原本・使用ルール。`icons/logo/` はMIT対象外 |
| `components/` | 部品ごとの利用ルール原本 |
| `tokens/` | カラー値・Tailwindテーマの管理元 |
| `src/pages/`・`src/styles/` | 紹介LP・共有スタイル |
| `src/stories/`・`src/icons/`・`.storybook/` | Storybook見本・資料・設定 |
| `scripts/` | アイコン生成・互換性検証・Astro見本描画 |
| `.github/`・`.agents/` | チーム開発テンプレート・エージェント用スキル |
| `docs/wiki/` | GitHub Wiki用Markdown原稿（PRのmainマージ後にActionsで自動同期） |

## VS Code の拡張機能

VS Code で `tokiwagi-ui` フォルダーを開き、拡張機能ビューで `@recommended` と検索すると、[`.vscode/extensions.json`](https://github.com/HikariTakahashi/tokiwagi-ui/blob/main/.vscode/extensions.json) に登録した拡張機能が表示されます。必要なものを選んでインストールしてください。開発・ビルドに必須の拡張機能はありません。

| 拡張機能 | 用途 |
| --- | --- |
| Astro (`astro-build.astro-vscode`) | `.astro` ファイルの補完・診断 |
| Tailwind CSS IntelliSense (`bradlc.vscode-tailwindcss`) | Tailwind CSS v4 のクラス補完・検査 |
| MDX (`unifiedjs.vscode-mdx`) | Storybook の `.mdx` 資料の編集 |
| Bun for Visual Studio Code (`oven.bun-vscode`) | Bun のテスト表示・デバッグ |
| CSS Variables (LSP) (`miclmn451.css-variables-vscode`) | カラートークンの補完・定義への移動 |
| GitHub Pull Requests (`GitHub.vscode-pull-request-github`) | Issue・PR の確認とレビュー |

Astro と Tailwind CSS IntelliSense は特に推奨します。CSS Variables (LSP) と GitHub Pull Requests は作業内容に応じて選べます。
