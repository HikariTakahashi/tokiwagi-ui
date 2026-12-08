# テスト方法

`tokiwagi-ui` ディレクトリで、CIと同じNode.js 22.23.4・Bun 1.4.5を使用して実行します。

```sh
bun install --frozen-lockfile
bun test
bun run check
bun run check:react-compat
bun run build
bun run build:storybook
```

Astro の出力は `dist/`、Storybook の出力は `storybook-static/` です。Vue・React・Astro向けの `TIcon` があります。Storybookの「コンポーネント/TIcon・TBrand・TLogo」はbell-offの使用例と同じストーリー形式です。Canvasには見本1つだけを中央表示し、設定は標準Controlsとargsで変更・URL保存します。TIconではReact・Vue・Astroを切り替えても公開名・サイズ・色を保持します。サイトの公開URLと更新手順は [Setup](Setup#github-pagesでの公開) を参照してください。

## npm ベータ配布物の確認

Bun 1.4.5 と Node.js 22.23.4 を使い、リポジトリのルートで実行します。

```sh
bun install --frozen-lockfile
bun run build:package
npm pack ./.npm-package --dry-run
package_dir=$(mktemp -d)
npm pack ./.npm-package --pack-destination "$package_dir"
tar -tzf "$package_dir/tokiwagi-ui-0.1.0-beta.1.tgz"
```

`.tgz` の一覧を dry-run と照合します。React・Vue の ESM と型定義、Astro コンポーネント、汎用アイコン、CSS・トークン、`README.md`、`LICENSE`、`src/styles/assets/tcheckbox-check.LICENSE` を確認します。ロゴ・`TLogo`・`TBrand` のファイルと参照、およびサイト・Storybook・テスト・開発設定が含まれていないことも確認します。

リポジトリ外の React・Vue・Astro アプリそれぞれで `npm install <.tgz の絶対パス>` を実行します。[Usage](Usage#npm-ベータ版) の入口と CSS を読み込み、型検査・本番ビルド・ブラウザー表示を確認します。Astro では初回 HTML と `TSlider` などのクライアントスクリプトも確認します。リポジトリ側では `bun run check` と `bun test` を実行します。

公開時は準備 PR のマージ後、`main` から再度ビルドし、検証した同じ `.tgz` を `npm publish <.tgz の絶対パス> --access public --tag beta` で手動公開します。`npm view tokiwagi-ui dist-tags --json` で `beta` が `0.1.0-beta.1` を指し、この版に `latest` が付いていないことを確認します。別のアプリで `npm install tokiwagi-ui@beta` を実行し、公開ページと検証結果を [Issue #225](https://github.com/HikariTakahashi/tokiwagi-ui/issues/225) に記録します。

`check:react-compat` は一時ディレクトリにReact・React DOMの18.0.0、18.3.1、19.0.0、開発依存の19系をそれぞれ導入します。各環境で公開型、テスト用APIの型、全336原本×4サイズのSSR、Happy DOM上の実コンポーネントのハイドレーション、props更新を検証します。依存取得にはネットワーク接続が必要です。通常の `node_modules` と `bun.lock` は変更せず、一時ディレクトリは成功・失敗にかかわらず削除します。各バージョンは既存のCIジョブ `tkw-react-compat` でも同じコマンドで継続検証します。

## Storybook上のコンポーネントテスト

Vitest addonを使い、ストーリーをPlaywrightのChromium上で実行します。依存関係の導入は、Storybookを起動する環境と同じターミナルで行ってください。Dev Containerはホストとは別の `node_modules` を使うため、ホストで導入済みでもコンテナ内で `bun install --frozen-lockfile` が必要です。初回はブラウザを準備し、addon導入前からStorybookを起動していた場合は依存関係の導入後に開発サーバーを再起動してください。

```sh
bun install --frozen-lockfile
bunx playwright install chromium
bun run storybook
```

Dev ContainerなどのLinux環境では、ブラウザ本体と必要なOSライブラリをまとめて `bunx playwright install --with-deps chromium` で導入します。コンテナの再作成後も必要に応じて実行してください。`Could not resolve addon "@storybook/addon-vitest"` が出る場合は、Storybookを停止し、同じ環境で上記の依存関係導入から実行し直してください。

サイドバー下部のテストウィジェットから「Run tests」を押すと全ストーリーを実行します。個別ストーリーやグループのメニューからもコンポーネントテストを実行できます。結果はサイドバーに表示され、操作テストの詳細はInteractionsパネルで確認・再実行できます。監視を有効にすると変更時に再実行します。

CLIでは、Storybookの開発サーバーを起動せずに実行できます。

```sh
bun run test:storybook        # 全ストーリーを1回実行
bun run test:storybook:watch  # 変更を監視（デバッグ用Storybookも起動）
bun run test:storybook -- src/stories/THeaderButton.stories.ts
```

CIの `tkw-storybook` は、Visual Testsと同じPlaywright公式コンテナー（`v1.64.1-noble`、SHA-256ダイジェスト固定）で、Storybookビルドと全ストーリーのコンポーネントテストを実行します。同梱のChromiumとOS依存関係を利用し、`playwright install --with-deps` や `apt` は実行しません。Bun 1.4.5はnpm経由で導入し、unzipの追加インストールも避けます。Chromiumにはホストの共有メモリを使わせます。Playwright更新時は、依存パッケージと両ワークフローのイメージ・ダイジェストを同時に更新してください。

カバレッジも計測する場合は、StorybookのテストウィジェットでCoverageを有効にして全ストーリーを実行します。CLIでは `bun run test:storybook --coverage` を使います。カバレッジ用の `@vitest/coverage-v8`・`@vitest/coverage-istanbul` はVitest本体と同じバージョンで開発依存に含めています。CLIのHTMLレポートは `coverage/index.html` に生成され、`coverage/` はGit・型検査の対象から除外します。`Cannot find package '@vitest/coverage-v8'` が出る場合は、Storybookを停止し、同じ環境（Dev Container利用時はコンテナ内）で `bun install --frozen-lockfile` を実行して再起動してください。

Coverage・Accessibilityをクリックしてもチェックが戻り、ブラウザのコンソールに `UniversalStoreFollowerTimeoutError` や `Cannot set state before store is ready` が出る場合は、画面とサーバーの状態同期が失敗しています。Storybookのページを再読み込みしてからテストウィジェットを開き、両方のチェックを有効にしてください。実行中はチェックを変更できません。Coverageを計測する場合はWatch modeをオフにし、ウィジェットの「Start test run」で全件実行します。チェック欄の右側にある結果ボタンは、検査結果ができるまで無効表示になります。

`storybook@10.6.5` の初期同期は既定1秒、接続監視の追加猶予は5秒で、全件結果の同期や重い集計中にタイムアウトする場合があります。`patches/storybook@10.6.5.patch` で初期同期を30秒、接続監視の追加猶予を120秒（通知間隔15秒との合計135秒）に調整しています。監視による切断動作は維持します。`scripts/storybook-connection.test.ts` では、遅れて状態が届いても設定変更できることと、集計中の無通信を待ったうえで応答が戻らなければ切断することを検証します。Storybook更新時はパッチとテストの参照先を併せて確認してください。 10.6.5への移植では内部チャンク名を更新し、Manager内のストア実装も同じ30秒に揃えています。

Dev ContainerではV8方式の全件計測でChromiumが終了したため、既定のカバレッジ方式はIstanbulにしています。`vitest.config.ts` の `storybook` プロジェクトでは `maxWorkers: 1` も指定し、Storybook・エディターと併用する場合のメモリ負荷を抑えながら、テスト間の隔離を保って直列実行します。

Linuxのテスト用Chromiumには `--js-flags=--max-old-space-size=256` を渡し、使い終わったiframeの回収を促します。256MBはV8のold-spaceの上限設定です。macOSではこの起動オプションを追加しません。

`bun run storybook` はNode.jsの `--max-old-space-size=768` を指定して起動します。この上限はVitest子プロセスにも引き継がれ、Storybook本体・VitestそれぞれのV8 old-spaceを768MiBに制限します。RSS全体の上限ではなく、ブラウザにも別途メモリが必要です。起動スクリプトを変更した場合は、既存のStorybookを停止して再起動してください。

同じ起動スクリプトで `VITEST_CHROMIUM_GC_DISK_THRESHOLD_GB=Infinity` を渡し、Vitest 4.1.12に組み込まれたLinux・Chromium・Playwright向けGCをファイル間で毎回実行します。本来は一時ディスクの空き容量が少ない場合の対策ですが、ここでは空き容量による抑止を外し、全件テストの繰り返しによるブラウザのメモリ増加も抑えます。テストごとのiframe隔離は維持します。`scripts/storybook-browser-gc.test.ts` で空き容量が多いLinuxでのGC実行とmacOSへの非適用を検証します。Vitest更新時は、この環境変数・ファイル間GCの実装・テストの参照先を確認してください。

高負荷時のカバレッジ計測・アクセシビリティ検査に対応するため、このプロジェクトの `testTimeout` は60秒です。THeaderButtonの操作テストでは、Astroの見本生成・取得を含む描画を最大30秒待ちます。時間内に描画・検査が完了しない場合は失敗として扱います。

Storybook本体からの全件実行では、Vitest子プロセスのIPCメッセージ履歴に過去のテスト結果全体が蓄積され、メモリ不足でブラウザやサーバーが終了する問題を確認しています。`@storybook/addon-vitest@10.6.5` には `patches/@storybook%2Faddon-vitest@10.6.5.patch` を適用し、`buffer: { ipc: false }` で履歴保存を無効にします。さらに、子プロセスから受け取ったストア通知をWeakSetで識別し、同じ子プロセスへ返送する際の重複シリアライズを防ぎます。画面への結果通知、画面からの実行要求、親ストアの同期応答、標準出力・標準エラーは維持します。`scripts/storybook-ipc.test.ts` でこの転送動作を検証しています。パッチは `bun install --frozen-lockfile` で自動適用されるため、Dev Containerでも同じコマンドで依存を更新してください。addonのバージョンを変更する場合は、パッチ・テストの参照先とStorybook本体からの全件実行を再確認します。

`Browser connection was closed while running tests` や `rpc is closed` は、テスト用ブラウザとの接続が失われた場合に発生します。Dev Containerでは実際にメモリ不足によるChromiumの強制終了を確認しています。タイムアウトの延長だけでは復旧しないため、上記パッチと起動スクリプトを適用してStorybookを再起動してください。未適用の環境では、ブラウザが終了した後にVitestへ古いセッションが残り、再実行で `Orchestrator not found` になる場合もあります。修正版を読み込むには、画面の再読み込みに加えてサーバー自体の再起動が必要です。

10.6.5への依存更新時には、macOSの既存環境で接続切断が起きる一方、クリーン環境では全347件が成功しました。全テストと開発サーバーを停止し、`node_modules/.vite`・`node_modules/.cache/storybook`の生成キャッシュを退避した後は、既存環境でも全件が成功しています。更新後に同じ症状が出る場合は、固定インストールとパッチの適用を確認したうえで、この切り分けも行ってください。

同じaddonパッチで、監視をオフにした手動再実行の前にVitestを再作成します。既存のブラウザとセッションを閉じ、前回の実行で保持されたメモリや切断後の状態を次回へ持ち越さないためです。未実行の初期ランナーはそのまま使い、監視モードも従来どおり再利用します。手動実行と監視モードの切り替え動作も `scripts/storybook-ipc.test.ts` で検証します。Vitest 4.1.12の `isFirstRun` を参照するため、Vitest更新時はこの判定も確認してください。

カバレッジ集計で `.tmp/coverage-*.json` の `ENOENT` が出る場合は、集計に必要な一時ファイルが失われています。実行中の `vitest.config.ts` などの設定変更や、同じカバレッジ出力先を使う複数のVitest実行を避けてください。テストと監視用CLIを停止してからStorybookを再起動し、Coverageを有効にして全ストーリーを実行します。実行中にカバレッジ出力先やキャッシュを削除しないでください。

`vitest.config.ts` の `storybook` プロジェクトだけを対象にします。既存の `bun test` とFirefox・WebKitの画像比較はそれぞれ独立して実行します。`play` のないストーリーも描画テストの対象です。アイコンの使用例には表示目的の `play` を追加しません。MDXのDocsページはテスト対象外です。Astroのストーリーでは、公開実コンポーネントから生成したHTML見本を検証します。

操作やアサーションを追加する場合は `storybook/test` とストーリーの `play` を使います。`canvas` 内を検索し、非同期描画には `findByRole` などを使ってください。例えば、無効なボタンのストーリーは次のように検証できます。

```ts
import { expect } from 'storybook/test';

// 無効な実ボタンが表示され、操作できないことを確認する。
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    const button = await canvas.findByRole('button', { name: '操作' });
    await expect(button).toBeVisible();
    await expect(button).toBeDisabled();
  },
};
```

`THeaderButton.stories.ts` にはReact・Vue・Astroそれぞれの有効／無効の例を収録し、操作名、選択状態、クリック、キーボードによる発火、無効時の操作抑止を検証します。各ステップと期待結果は日本語で記述してください。CIでは既存の `tkw-storybook` 内でChromiumを準備し、静的ビルドに続けて同じテストを実行します。静的に公開されたStorybookではVitestの実行サーバーが動かないため、テストの新規実行にはローカル開発環境またはCLIを使います。

### アクセシビリティテスト

`@storybook/addon-a11y` により、各ストーリーをaxe-coreで検査します。Storybookを再起動し、標準のAccessibilityパネルを開くと、違反・成功・手動確認が必要な項目の詳細を確認できます。テストウィジェットのAccessibilityを有効にしてコンポーネントテストを実行すると、結果がサイドバーにも表示されます。Dev Containerでは起動前にコンテナ内で `bun install --frozen-lockfile` を実行してください。

共通の `.storybook/preview.ts` で `a11y.test: 'error'` を指定しています。既存の `bun run test:storybook` とCIの `tkw-storybook` で描画・操作テストと併せて自動実行し、検出した違反はテスト失敗として報告します。追加のテストコマンドやsetupファイルは不要です。設定と実行方法は[Storybook公式ガイド](https://storybook.js.org/docs/writing-tests/accessibility-testing)も参照してください。

検査対象はストーリーで描画された状態です。Controlsの全組み合わせや、操作後の全状態を網羅するものではありません。自動検査の成功に加えて、キーボード操作、フォーカス、実Safari・VoiceOverなどでの手動確認も行ってください。

### Storybook内のビジュアルテスト（Chromatic）

`@chromatic-com/storybook` を登録し、Visual TestsパネルからChromaticのビジュアルテストを利用できます。Dev Containerではコンテナ内で `bun install --frozen-lockfile` を実行し、Storybookを再起動してください。

初回はVisual Testsパネルの「Get started for free」からChromaticへログインし、利用するプロジェクトを接続します。`chromatic.config.json` には接続したプロジェクトの `projectId` と、既存の `build:storybook` を使うための `buildScriptName` を保持します。`projectId` はプロジェクト識別子で、秘密の `projectToken` とは異なります。

接続後はサイドバーのVisual tests実行ボタンからストーリーをChromaticへアップロードして撮影・比較します。差分はVisual Testsパネルで確認し、意図した変更だけを基準として承認します。撮影はChromaticのクラウドで実行され、利用プランのスナップショット枠に計上されます。詳細は[Chromatic公式ガイド](https://docs.chromatic.com/docs/visual-tests-addon/)を参照してください。

既存の `bun run test:visual` とGitHub Actionsの `Visual Tests` は、Firefox・WebKitによるアイコン画像比較として継続します。Chromaticの基準・結果とは別に管理します。`bun run test:storybook` はVitestの描画・操作・アクセシビリティ検査であり、Chromaticの撮影・比較は実行しません。Chromaticへの自動アップロードを行うCIジョブも追加していません。

### React互換性の検証結果

2026年11月16日、[Issue #99](https://github.com/HikariTakahashi/tokiwagi-ui/issues/99)でReact・React DOM 19.3.1への更新に合わせて再検証しました。初回の互換性検証は[Issue #29](https://github.com/HikariTakahashi/tokiwagi-ui/issues/29)で実施しています。コンポーネントの対応範囲はpeer dependencyの `^18.0.0 || ^19.0.0` を維持します。ReactとReact DOMは表の同一バージョンを組み合わせています。開発依存の行は `package.json` に追従し、他の3行は固定します。

| React / React DOM | `@types/react` | `@types/react-dom` | 公開型 | テスト用APIの型 | SSR・DOMハイドレーション・props更新 |
| --- | --- | --- | --- | --- | --- |
| 18.0.0（18系の下限） | 18.3.18 | 18.3.5 | 成功 | 成功 | 31件成功 |
| 18.3.1（既存対象） | 18.3.18 | 18.3.5 | 成功 | 成功 | 31件成功 |
| 19.0.0（19系の下限） | 19.0.0 | 19.0.0 | 成功 | 成功 | 31件成功 |
| 19.3.1（現在の開発依存） | 19.3.0 | 19.3.0 | 成功 | 成功 | 31件成功 |

互換性チェックは一時環境で実行し、通常の開発依存はReact・React DOM 19.3.1を維持しました。固定インストール前後と互換性チェック後で `bun.lock` のSHA-256が一致することも確認しました。

公開入口からTIcon・TLogo・TBrand・ヘッダー部品・TTextの許可propsと拒否すべき値を型検査します。SSR出力を `hydrateRoot` に渡し、SVG・画像・名称のDOMを再利用し、復旧エラーやconsole警告が出ないことを確認します。TIconではIDとクリッピング参照、複数rootの `identifierPrefix` による分離、図柄・サイズ・色・クラスの更新と復元を検証します。TLogo・TBrandではサイズや装飾状態の更新、原本画像の保持、親リンクの操作も検証します。ヘッダー部品では属性・選択状態・active・イベント・配置・背景色、TTextでは内容・属性・設定・イベントの更新も検証します。これはHappy DOMによるDOM検証で、実ブラウザの見た目の確認とは別です。

React本体の下限とテスト用API・型定義の提供範囲は区別します。React 18.0.0は `React.act` をexportしないため、テスト専用の `src/react/test-act.ts` で `react-dom/test-utils` の `act` に切り替えます。新しいバージョンでは `React.act` を使い、非推奨警告を抑制しません（[React公式の案内](https://react.dev/warnings/react-dom-test-utils)）。アプリ向け公開入口はこのヘルパーを読み込みません。

初期調査では `@types/react`・`@types/react-dom` とも18.0.0でも公開型の検査は成功しました（旧React型の依存先 `@types/scheduler` は0.16.8に固定）。一方、`@types/react-dom` 18.0.0・18.0.11には `renderToString` の第2引数の型宣言がなく、`identifierPrefix` を使うテストの型検査は失敗しました。継続検証ではこのSSR用APIを表現できる18.3.18・18.3.5の型定義を使います。テスト用の型定義を揃えるための選択であり、コンポーネントの実行時下限を18.3へ変更するものではありません。すべての過去の型定義の組み合わせへの対応は保証しません。


## GitHub ActionsでのCI

[CIワークフロー](https://github.com/HikariTakahashi/tokiwagi-ui/blob/main/.github/workflows/ci.yml)は、main向けPRの作成・更新・再オープン、mainへのpush、Actions画面からの手動実行で起動します。ワークフローは文書だけの変更でも起動しますが、変更判定ジョブが必要なチェックだけを選びます。PRでは変更を含むマージ結果を取得し、mainのコードだけを検証する構成にはしません。

以下の5ジョブを独立したジョブとして定義し、必要と判定されたものを並列実行します。1つが失敗しても他の検証は継続します。同じPRの更新で新しい実行が始まると、古い実行は中止されます。

| チェック名 | コマンド | 確認内容 |
| --- | --- | --- |
| `tkw-typecheck` | `bun run check` | 型・Astroテンプレート・公開型の検査 |
| `tkw-tests` | `bun test` | 色・アイコン・各方式の部品・見本・Wiki同期のテスト |
| `tkw-react-compat` | `bun run check:react-compat` | React 18.0.0・18.3.1・19.0.0・開発依存19系の公開型・テスト用APIの型・SSR・ハイドレーション・更新 |
| `tkw-build` | `bun run build` | Astro紹介ページの静的ビルド |
| `tkw-storybook` | `bun run build:storybook`・`bun run test:storybook` | Astro見本生成を含むStorybookの静的ビルドとChromium上のコンポーネントテスト |

各ジョブはUbuntu 24.04・Node.js 22.23.4・Bun 1.4.5を使用し、`bun install --frozen-lockfile`で本体の依存関係を導入します。Bunを準備する各ジョブのログには`bun --version`の結果を残します。React互換性チェックの一時環境は既存スクリプトで別途依存取得を行うため、ネットワーク接続が必要です。各ジョブの制限時間は30分、リポジトリへの権限は読み取りのみです。利用するActionはコミットSHAで固定します。CIからWiki・サイト・パッケージの公開は行いません。

### 変更内容に応じた実行・省略

通常CIとVisual Testsは共通の `scripts/ci-changes.ts` で変更を判定します。変更判定はBunとGitだけで動き、依存パッケージは導入しません。PRは分岐元から先端まで、mainへのpushは更新前後の全コミットを比較します。改名は旧名と新名、削除は削除前のパスを対象にし、複数変更では必要な検証を合算します。実際の検証は従来どおりPRのマージ結果で行います。

| チェック | 実行する変更 |
| --- | --- |
| `tkw-typecheck` | src・scripts・Storybook設定内のTypeScript／TSX／Astro／Vueと型定義、Playwright設定・画像比較テスト |
| `tkw-tests` | 共通処理、各方式の部品、Storybook関連コード・MDX、原本SVG・個別README、部品README、トークン、通常テスト、検証・生成・同期・転送スクリプト、Wiki同期・レポート転送・基準画像承認の補助ワークフロー |
| `tkw-react-compat` | React配下、Reactが参照する共通処理（icon-assets・icon-sources・icon-search-labels・logo・brand）とテストヘルパー、SVG、React互換性検証スクリプト |
| `tkw-build` | 紹介ページ、共通CSS、トークン、原本SVG・個別README、パレット・アイコンカタログ・SVG変換・検索別名処理 |
| `tkw-storybook` | Storybook設定・ストーリー・MDX・表示用CSS、各方式の実部品と共通処理、原本SVG・個別README、部品README、トークン、Astro見本生成処理 |
| `tkw-visual` | Storybookビルド対象に加え、Playwright設定・画像比較テスト・画像比較実行・基準画像取得・レポート生成処理 |

通常のテスト専用ファイルは型検査と通常テストだけに含めます。React配下のテストとReact用共通ヘルパーはReact互換性にも含めます。型検査専用ファイルは型検査だけ、React用はReact互換性にも含めます。これらの専用ファイルをビルド・撮影の変更として扱いません。

スキル配下のMarkdown、ルートのREADME・AGENTS・CLAUDE、docs配下のMarkdownに加え、次のファイルだけの変更では全6チェックを省略します。

- `.agents/skills/*/agents/openai.yaml`
- `.github/ISSUE_TEMPLATE/*.md`、`.github/PULL_REQUEST_TEMPLATE.md`
- `.vscode/extensions.json`、`.vscode/settings.json`
- `.devcontainer/Dockerfile`、`.devcontainer/devcontainer.json`、`.devcontainer/devcontainer-lock.json`
- ルートの `LICENSE`、`LICENSE-SCOPE.md`
- `package-lock.json`（現在の依存導入は `bun.lock` を使用。npmでの検証を導入する場合は判定を見直す）

次の補助ワークフローだけの変更では `tkw-tests` だけを実行します。全単体テストを維持し、個別テストへの絞り込みは行いません。

| 対象 | 単体テストで確認する内容 |
| --- | --- |
| `.github/workflows/sync-wiki.yml` | 起動イベント・対象パス・main限定条件・権限・取得先・同期前のテスト・原稿と公開先の引き渡し、および同期処理 |
| `.github/workflows/visual-transfer.yml` | 対象ワークフロー・mainからのコード取得・権限・実行IDとSecretの受け渡し・画像比較省略時の停止・失敗時の通知条件、および転送・通知処理 |
| `.github/workflows/visual-approve.yml` | 手動起動・必須の実行ID・main限定条件・権限・生成元検証付きの承認コマンド・環境変数、および基準画像の検証と切り替え処理 |

補助ワークフローの設定は `scripts/ci-workflows.test.ts`、実処理は既存の同期・転送・通知・基準画像テストで検証します。これらのテストはGitHubへの公開・転送・承認を実行しません。

上記以外の変更が混在する場合は、その変更に必要なチェックを実行します。`icons/*/README.md` と `components/*/README.md` は表示・テストに使うため除外しません。スキル配下の実行スクリプトや、VS Code・Dev Container配下の未指定ファイルも一括除外しません。`package.json`・`bun.lock`・共通設定・上記3件以外のワークフロー・判定処理自身・未分類ファイルの変更は全チェックを実行します。

`.gitignore` は変更内容をファイル名だけでは区別できないため、全6チェックを維持します。`scripts/gitignore.test.ts` は一時Gitリポジトリで `git check-ignore` を実行し、生成物・環境ファイルが除外され、ソース・テスト・設定・`.env.example` が誤って除外されないことを確認します。

Actions画面のCIまたはVisual Testsで「Run workflow」を選ぶと、差分条件によらず全対象チェックを実行できます。Visual Testsの基準画像候補生成オプションは従来どおりです。各実行のSummaryと「変更ファイルを判定」ジョブに、チェックごとの実行／省略理由を表示します。不要なチェックはジョブ自体をSkippedにするため、依存導入・ビルド・ブラウザ起動を行いません。

比較する履歴を取得できない場合は全チェックを実行します。判定処理そのものの異常終了は既存チェックにも失敗として報告し、判定失敗を省略成功にしません。キャンセルされた実行は成功の代わりに扱いません。

画像比較がSkippedなら、Transfer Visual Reportsも最新試行のジョブ状態を依存導入前に確認し、転送・公開通知・PRコメントを省略します。手動再転送も同じ判定です。画像比較が失敗した場合や、撮影前の障害で成果物がない場合の通知は維持します。Wiki公開の条件は変更しません。

### マージ条件

GitHub側の既存ルールセット「main via pull request」に、上記5チェックを必須条件とします。必要なチェックは成功、不要なチェックはジョブ条件によるSkippedで満たします。チェック名は維持します。ワークフロー全体をパス条件で止めるとチェック未報告で待機するため、その方法は使いません。提供元は実際のチェック結果から確認したGitHub Actionsに固定し、mainの最新変更を取り込んだ状態での成功を要求します。既存のPR必須・承認数0・バイパス対象なしの設定は維持します。

ワークフローを追加するだけでは、このGitHub側の設定は変更されません。導入時はPR上で全チェックの成功を確認してから必須条件を設定し、失敗時のマージ禁止と復元後の成功を確認します。実施結果は導入PRに記録します。チェック名を変更する場合は、ルールセットの必須チェック名も合わせて更新してください。

### 失敗時の調査と再実行

1. PRのChecks、または[Actions](https://github.com/HikariTakahashi/tokiwagi-ui/actions)の「CI」から、失敗したジョブとステップのログを確認します。
2. コードの問題なら、上表の対応コマンドをローカルで実行して原因を修正します。依存導入の失敗では`package.json`と`bun.lock`の整合性、通信、指定した実行環境を確認します。ロックファイルを更新する必要がある場合はローカルで更新してPRに含め、CIの固定インストールを外して回避しません。
3. 修正をPRへpushすると変更を再判定し、必要なジョブを自動で再実行します。一時的な通信失敗などでコード変更が不要なら、Actionsの「Re-run failed jobs」で失敗したジョブを再実行します。
4. mainが更新されている場合はその変更を作業ブランチへ取り込み、再検証します。PRの最新の検証対象について、必要なチェックが成功し、Skippedの理由が変更範囲と一致していることを確認してからマージします。古い実行や中止された実行を成功の代わりに扱いません。

ビルド成功は見た目やキーボード操作の正しさまで保証しません。UI変更時のブラウザ確認は、引き続き以下の作業ルールに従います。

## アイコンの画像比較（Visual Tests）

[Issue #32](https://github.com/HikariTakahashi/tokiwagi-ui/issues/32)の画像比較基盤として、Playwright 1.64.1で既存のStorybook「コンポーネント/TIcon」の公開React／Vueコンポーネントを撮影します。線の `bell`、塗りの `grip-vertical`、クリッピングの `moon`・`tool` を、16・20・24・32px、Firefox・WebKitで検証します。計64条件で、空の画面でないこととサイズを確認してから、図柄と周囲16pxの余白を比較します。背景・前景は既存のニュートラルトークンを使用します。

`e2e/icons.visual.ts` と `playwright.config.ts` が実行元です。画面は800×600px、倍率1、ライトモードに固定し、アニメーションを停止します。ピクセル差を許容せず、通常実行で基準画像を作成・変更しません。Playwright Testは `.visual.ts` を対象とし、既存のBun Testから分離します。

### 画像の保存先と閲覧方法

| 用途 | 保存先 | 保存期間 |
| --- | --- | --- |
| 承認済みの基準画像64枚 | [保管用リポジトリ](https://github.com/HikariTakahashi/tokiwagi-ui-visual-results)のRelease `visual-test-baselines` のZIP | 継続保存。更新前のZIPも履歴として保持 |
| 成功・失敗した各テストの結果ZIP | 保管用リポジトリのRelease `visual-report-<run_id>-<run_attempt>` | 作成から7日。定期処理でReleaseごと削除 |
| 画像一覧と差分レポートの閲覧 | 保管用リポジトリのGitHub Pages | 7日間を対象に公開 |
| レポートと基準画像候補の受け渡し | GitHub Actions Artifacts | 7日間 |
| 公開処理用のPages成果物 | GitHub Actions Artifacts | 1日間 |

公開先は **[画像比較レポート一覧](https://hikaritakahashi.github.io/tokiwagi-ui-visual-results/)** です。公開処理が完了すると、実行ごとの画像一覧からPNGを直接開き、「詳細・差分を見る」からPlaywrightレポートへ移動できます。失敗した条件ではExpected（基準）・Actual（今回）・Diff（差分）を確認します。成功した条件の今回画像も一覧に残します。テスト開始前に失敗して画像がない場合はActionsのログを確認してください。

基準画像・レポートは公開される構成です。画像をGitの追跡対象にせず、基準画像の一時キャッシュ `.visual-baselines/`、候補 `.visual-candidates/`、レポート `playwright-report/`・`test-results/`、公開ファイル `.visual-site/` はGit管理から除外します。移行前にコミットしたPNGは過去のGit履歴に残ります。履歴の書き換えは行いません。

`Transfer Visual Reports` がテスト完了後に元リポジトリの成果物を保管用リポジトリのReleaseへ転送し、公開更新を通知します。保管用リポジトリの `Publish Visual Reports` は通知時と毎時17分に期限切れReleaseを削除し、有効なレポートだけでサイトを作り直します。古い一覧項目と画像・HTMLのファイルも公開対象から除去します。転送や再転送で保存期間を延長せず、元の成果物の作成日時を引き継ぎます。厳密な秒単位のアクセス遮断ではなく、定期実行の遅延・失敗や配信キャッシュにより削除が遅れる場合があります。定期実行が失敗した場合はログを確認し、手動で再実行してください。ダウンロード済みの画像は回収できません。

### ローカルのコマンド

```sh
bun run test:visual        # 外部の承認済み基準画像を取得して比較
bun run test:visual:update # 更新候補を作成。外部の承認済み画像は変更しない
bun run test:visual:report # ローカルのPlaywrightレポートを開く
```

通常実行は保管用リポジトリのRelease本文の参照情報からZIPを取得し、SHA-256・生成元コミット・Playwrightバージョン・64条件・PNG寸法を検証して `.visual-baselines/` に展開します。取得失敗や不整合はテスト失敗として扱います。認証が必要な環境では `GH_TOKEN` を設定します。オフライン検証では明示的に `TKW_VISUAL_BASELINE_ARCHIVE=/path/to/baselines.zip` を指定でき、同じ検証を通したZIPを使用します。

各実行はStorybookの静的ビルドと127.0.0.1:6006での配信を開始・終了します。同ポートの既存サーバーは再利用しないため、専用コンテナーでの実行を推奨します。Macでの調査には先に `bunx --no-install playwright install firefox webkit` を実行します。基準画像はLinux用であり、Macでの撮影結果をCIの基準として承認しません。

### CIと同じ環境で比較する

Linux amd64の公式Playwrightコンテナーを使います。イメージ・Playwright・Node.js・BunはCIと同じバージョンに固定します。依存関係を専用の一時ボリュームへ導入し、ホストの `node_modules` を変更しません。Apple Siliconでも `linux/amd64` を指定します。外部基準画像と依存関係の取得にはネットワーク接続が必要です。

```sh
docker run --rm --platform linux/amd64 --ipc=host \
  -v "$PWD":/work -v /work/node_modules -w /work -e CI=true \
  mcr.microsoft.com/playwright:v1.64.1-noble@sha256:47b510dd9230bf0b9bfc9b20102241e577ea7a99334ab4c3ca19f19770e9b8ea \
  bash -lc 'npm install --prefix /tmp/tkw-visual-tools --no-package-lock node@22.23.4 bun@1.4.5 &&
    export PATH="/tmp/tkw-visual-tools/node_modules/.bin:$PATH" &&
    bun install --frozen-lockfile &&
    bun run test:visual'
```

候補を生成する場合は最後を `bun run test:visual:update` に変更します。全64条件が成功すると `.visual-candidates/baselines.zip` を生成します。ローカル実行だけでは外部基準の切り替えを行いません。

CIでは `setup-bun` がZIPを展開するため、コンテナーに含まれない `unzip` を事前に導入します。また、Firefoxが起動を拒否しないよう、GitHub Actionsのホームディレクトリを実行ユーザーの所有に合わせます。上記Docker例はnpm経由でBunを導入するため、Action自体の導入経路の検証とは分けます。

### Actionsでの実行・基準画像の承認

`Visual Tests`（`.github/workflows/visual.yml`）はmain向けPR、mainへのpush、手動実行で `tkw-visual` を実行します。通常は承認済み画像との比較だけです。読み取り権限で実行し、制限時間は30分、ActionとコンテナーはSHA・ダイジェストで固定します。成功・失敗ともに `visual-report-<run_id>-<run_attempt>` を7日保存し、main上の転送ワークフローを経て、保管用リポジトリの公開ワークフローで専用URLへ反映します。fork由来の実行は外部公開せず、Actionsの成果物で確認します。ActionsのSummaryにも実行別URLを記載します。

同じリポジトリのPRでは、テスト終了後に `Transfer Visual Reports` が画像の公開を確認し、PRのConversationへ以下の形式で自動コメントします。PR本文へ結果画像を追加しません。

```text
✅ ビジュアルテスト完了
対象コミット：`aaaaaaa`
成功：64件 ／ 失敗：0件
保存期間：2026-11-07 13:38:39 JST
（確認用画像を表示）
```

対象コミットはテストしたコミットの短いSHA、保存期間は元の成果物の期限を日本時間で表示します。画像は失敗した条件を優先し、全件成功時は最初の撮影画像を表示します。画像をクリックすると全条件の画像一覧と差分レポートへ移動できます。画像・ZIPの保管先と7日間の保持方針は共通で、GitHubへの画像の再アップロードは行いません。コメントの文字は履歴として残り、画像の削除後は表示できなくなります。

実行IDと再実行回数ごとに1コメントを作成し、同じ実行の再転送ではbot自身のコメントだけを更新します。次のコミットやテストの再実行は別コメントです。公開確認は最大24回（20秒間隔）行い、公開できなかった場合は集計とActionsの確認先を通知します。撮影前の障害など集計ファイルがない場合は「取得できず」と表示します。スキップは成功・失敗に含めません。mainへのpush、手動の基準画像候補生成、fork由来の実行はPRコメントの対象外です。

基準画像を変更するときは次の手順を使います。

1. **Visual Tests → Run workflow** で対象ブランチを選び、`update_baselines` をオンにします。
2. 成功した実行の公開画像一覧で全64条件を確認します。候補ZIPは `visual-baselines-<run_id>-<run_attempt>` として7日保存されます。意図しない崩れはコードを修正し、基準画像の更新で解消しません。
3. **Approve Visual Baselines → Run workflow** で `main` を選び、確認した候補生成の実行IDを入力します。
4. 承認処理は同じリポジトリの成功した手動実行・候補の生成元・64条件を検証し、Releaseへ新しいZIPを保存します。保存完了後に参照を切り替え、旧ZIPは保持します。commit・pushは行いません。
5. 更新フラグなしで対象PRの画像比較を再実行し、成功を確認します。Playwright更新時も同じ手順で再確認します。

通常のPRテストと基準画像承認の組み込みトークンは読み取り権限を維持します。転送ワークフローの組み込みトークンには、PRコメントのため `pull-requests: write` を付与します。転送・承認処理だけが、保管用リポジトリに限定した `VISUAL_STORAGE_TOKEN` を使用します。通常のPRテストへこのSecretを渡しません。転送・通知はmainのコードでZIPを処理し、PR側のコードを権限付きジョブで実行しません。保管用リポジトリの公開処理は期限切れReleaseの削除に `contents: write`、Pagesデプロイに `pages: write` と `id-token: write` を使用します。

初回は以下の設定が必要です。

1. 保管用の公開リポジトリ `HikariTakahashi/tokiwagi-ui-visual-results` を作成し、公開・削除処理をmainへ登録します。
2. 保管用リポジトリの **Settings → Pages → Build and deployment → Source** を **GitHub Actions** にします。
3. [Fine-grained tokenの作成画面](https://github.com/settings/personal-access-tokens/new)でResource ownerを `HikariTakahashi`、Repository accessを **Only select repositories** にし、**`tokiwagi-ui-visual-results` だけ**を選択します。Repository permissionsの **Contents: Read and write** を付与します。有効期限を設定し、期限前に更新してください。
4. 元リポジトリ `tokiwagi-ui` の **Settings → Secrets and variables → Actions → New repository secret** で、Nameを **`VISUAL_STORAGE_TOKEN`** とし、発行したトークンをSecretへ登録します。値はGit・文書・チャットに記載しません。
5. 確認済みの初期基準64枚を保管用リポジトリのReleaseへ登録し、通常比較が成功することを確認します。
6. 元リポジトリの本ワークフローをmainへ導入します。その後はテスト完了時の転送と候補の手動承認が使えます。

トークンによるRelease保存・公開更新通知には保管用リポジトリのContents書き込み権限を使います。元リポジトリへの書き込み権限を与える必要はありません。設定の詳細は[トークン管理](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)・[Actions Secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)を参照してください。

### 検証範囲

移行前のコミットe020d56では、[GitHub上のVisual Tests](https://github.com/HikariTakahashi/tokiwagi-ui/actions/runs/41031486178)で全64条件と、既存の5つのCIチェックの成功を確認しています。外部保存への移行では、同じ64枚を約63KBのZIPへ退避し、整合性を検証してから作業ツリーのPNGを削除します。外部への初回登録とPages公開の完了は、導入PRの検証欄に別途記録します。

2026年10月30日、外部保存への移行について以下をローカルで検証しました。GitHub Releaseへの初回アップロード・Pages設定・main上の公開ワークフロー実行は、この結果に含めません。

| 検証 | 結果 |
| --- | --- |
| 外部ZIPの復元と比較 | CIと同じ固定コンテナーで64条件成功。成功画像64枚とHTML一覧を生成 |
| 差分の検出 | 一時ZIP内のReact・moon・16px・Firefoxの基準だけを別図柄にし、77ピクセルの差で失敗。Expected・Actual・Diff・トレースを生成。正しい基準へ復元済み |
| 画面と操作 | デスクトップ・375px幅で画像表示、64枚の読み込み、横はみ出しなし、キーボードフォーカス、画像一覧から詳細への遷移、差分の並列表示を確認 |
| 保存・転送処理の単体テスト | 元リポジトリで11件成功。保管先の公開・削除処理は5件成功。7日境界・期限切れReleaseと画像の削除・不正ZIP・失敗時の参照維持・トークン分離などを確認。通信は模擬 |
| 既存検証を含む単体テスト | `bun test`：元リポジトリ128件、保管用リポジトリ5件成功 |
| 型検査・ビルド | 型検査、Astro・Storybookのビルド成功。型検査には既存のReact非推奨ヒント1件 |
| ワークフロー | 画像比較・転送・承認と、保管先の公開の4ファイルでactionlint成功 |

2026年10月31日、専用リポジトリの作成とPagesのActions公開設定を完了し、[初回公開ワークフロー](https://github.com/HikariTakahashi/tokiwagi-ui-visual-results/actions/runs/41168615505)が成功しました。[初期基準画像のRelease](https://github.com/HikariTakahashi/tokiwagi-ui-visual-results/releases/tag/visual-test-baselines)へ64枚のZIP（63,045 bytes）を登録し、外部から再取得してSHA-256と全64条件の整合性を確認済みです。元リポジトリの自動転送・手動承認はmainへの導入後に稼働します。

本テストは単体アイコンの描画回帰が対象です。複数アイコンの同時表示、親button／linkのキーボード操作、実Safari・VoiceOverの読み上げは、この画像比較だけで完了扱いにしません。Issue #32には実機環境・期待結果・実結果の記録が残ります。PlaywrightのWebKit検証は実Safari・VoiceOverの確認と区別します。マージ必須条件への `tkw-visual` 追加もGitHub側で別途設定・確認が必要です。

## テスト環境と対象

単体テストのランナーはBun Test（`bun:test`）です。DOMとハイドレーションの検証にはHappy DOM、React・VueのSSRには各フレームワークのサーバー描画機能、AstroにはコンパイラとContainer APIを使用します。StorybookのコンポーネントテストはVitestのブラウザモード、画像比較はPlaywright Testで別に実行します。

- `src/lib/*.test.ts`：トークンの読み込み、色の組み合わせ、アイコン原本・公開名・変換。
- `src/react/`・`src/vue/`・`src/astro/` のテスト：公開Props、サイズ・不正入力、全原本の描画、ID分離、SSR・ハイドレーション（対応方式）。
- `src/stories/`・`src/stories/components/` のテスト：原本資料の参照、見本の切り替え・非同期読込、URL保存など。
- `scripts/sync-wiki.test.ts`：一時的なGitリポジトリでWiki原稿の初回登録・追加・更新・削除・改名・差分なし、対象外ページと画像の保持、不正入力での停止を検証します。単独実行は `bun test scripts/sync-wiki.test.ts` で、BunとGit以外の依存やネットワーク接続は不要です。実際のGitHub Actions認証・Wikiへのpushは、mainマージ後の公開確認で別途検証します。
- `scripts/visual-*.test.ts`：画像アーカイブの整合性・不正入力、基準画像更新の失敗時の保持、転送期限と転送先の認証分離を検証します。GitHub通信は模擬し、実サービスへのアップロード・公開は行いません。期限切れReleaseと公開ファイルの削除は保管用リポジトリのテストで検証します。
- `e2e/*.visual.ts`：PlaywrightによるFirefox・WebKitの画像比較。`bun test` の対象には含めません。
- `bun run check`：Astro Checkによる型・テンプレートの診断。型検査用ファイルも確認します。
- `bun run build`・`bun run build:storybook`：紹介ページと静的資料のビルド確認。

56組の既定の前景・背景ペアについてコントラストを検証します。イエローの通常・ホバー・押下の白文字は既知の基準不足3組として、実測値と不足が検出されることを確認します。基準を引き下げて合格扱いにしません。他のプライマリーとライム・オレンジの通常・ホバーは大きな白文字で3:1以上、押下の白文字と全色の淡い背景の濃い文字は4.5:1以上です。ネイビーとセマンティックは4.5:1以上です。ブランド部品のテストも既存実装の回帰確認として残しますが、MITによる利用許諾とは別です。

## テスト追加時の基本ルール

- `describe` と `test` の名前は日本語にします。
- 各テスト直前に、目的・条件・期待結果を日本語コメントで記載します。
- 公開API・不正値・複数インスタンスなど、意味のある境界を検証します。
- テストを変更したら `bun test` を実行します。
- UI変更時は型検査・両ビルドに加え、モバイル／デスクトップ、キーボードフォーカス、ホバー・押下をブラウザで確認します。
- 実行していない項目・ネットワーク制約・失敗した項目をPRの検証欄に明記します。ブラウザでの確認をBun Testだけで代替したと報告しません。
