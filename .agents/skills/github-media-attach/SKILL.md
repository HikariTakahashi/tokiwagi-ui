---
name: github-media-attach
description: Tokiwagi UIのUI変更の画面確認・撮影や、スクリーンショット・動画のPR・Issue・コメントへの添付と表示確認に使う。PRの添付画像は原則としてCLI/API、添付動画はCLIからヘッドレスブラウザーを起動して確認する。
---

# スクリーンショット・動画のGitHub添付

対象は `HikariTakahashi/tokiwagi-ui`。添付には利用できる場合は公式 GitHub CLI の `--attach` を使う。PR 作成には [github-pr](../github-pr/SKILL.md) を併用する。添付の依頼だけで新規 PR・Issue、コミット、Push を行わない。

## 画面確認と撮影

- UI変更はブラウザーで表示と操作を確認する。確認と撮影には利用可能なブラウザーツール、Playwright、手動操作などを使える。変更箇所と画面の文脈が分かるスクリーンショットを撮影し、操作の流れを示す必要がある場合は動画も添付する。動画には利用可能な録画機能で撮影したものか提供済みのファイルを使う。
- 保存先は一時ディレクトリを使い、画像・動画をリポジトリへコミットしない。添付前に画像を目視、動画を再生して内容を確認する。
- 画像はPNG・JPEG・GIFなど、動画はMP4・MOV・WebMに対応。動画の互換性にはMP4/H.264を優先する。画像・GIFは10MB、動画は無料プラン10MB・有料プラン100MBが上限。プランが不明なら10MB以内を目安とし、必要なら[公式の形式・容量制限](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/attaching-files)を確認する。
## 添付方法の選択

- CLI 添付には、使用するコマンドの `--attach` 対応と、認証中のアカウントの投稿先リポジトリへの Push 権限が必要。対象コマンドの `--help` で `--attach` の対応を確認し、`gh auth status` で確認したアカウントに投稿先への Push 権限があることを確かめる。フォークから本体へ出す PR の投稿先は本体 `HikariTakahashi/tokiwagi-ui`。
- インストール済みの CLI が未対応の場合は、`cli/cli` の公式リリースから OS・CPU に合う対応版を一時ディレクトリへ取得し、その実行ファイルの絶対パスで使うこともできる。
- CLI 添付が使えない場合は、投稿先で添付できる権限があれば、GitHub のブラウザー画面の入力欄でファイル選択またはドラッグ＆ドロップを使う。アップロードで挿入された参照を PR の「添付ファイル」欄など適切な位置に置く。

## CLI で本文に埋め込む

PR・Issueの既存本文は、操作直前に取得して一時UTF-8ファイルに保存する。PRでは「添付ファイル」欄など適切な位置へ説明と参照を加え、他の本文を保持する。更新直前に本文が変わっていれば最新内容へ追記し直す。

画像は意味のある代替テキストを付ける。本文で参照するローカルパスと `--attach` のパスを揃えると、その位置でGitHubの画像URLへ置き換わる。

```markdown
![変更したStorybookの画面](/absolute/path/screenshot.png)
```

動画をプレーヤー表示にする場合は、次の参照だけを独立した段落に置き、説明は別段落に書く。文中に埋め込むとリンク表示になる。動画には代替テキストや `#説明` を指定しない。

```markdown
![](/absolute/path/interaction.mp4)
```

```sh
gh pr edit PR_NUMBER --repo HikariTakahashi/tokiwagi-ui \
  --body-file /absolute/path/body.md \
  --attach /absolute/path/screenshot.png \
  --attach /absolute/path/interaction.mp4
```

- 新規PRは `gh pr create`、Issue本文は `gh issue create` / `gh issue edit`、依頼されたコメントへの添付は `gh pr comment` / `gh issue comment` の同じオプションを使う。
- 本文にないファイルは末尾に追加される。既存本文への末尾追加だけなら `gh pr edit PR_NUMBER --repo HikariTakahashi/tokiwagi-ui --attach '/absolute/path/screenshot.png#画面の説明'` も使える。動画には `#` を付けない。
- 同じファイルを二重指定しない。複数添付は `--attach` を繰り返す。未公開のローカルパスだけをPR本文に残さず、添付成功後のURLを使う。

## PR本文の添付動画を確認する

1. `gh pr view PR_NUMBER --repo HikariTakahashi/tokiwagi-ui --json body --jq .body` などで投稿後のPR本文を読み戻し、「添付ファイル」欄の動画の位置と本数を確認する。CLIからPlaywrightなどのヘッドレスブラウザーを起動し、PRの会話ページを開く。
2. PR本文の動画プレーヤーを表示する。折りたたまれていれば開き、各動画を再生して `currentTime` が再生前の値より進むことと、`play()` の失敗や `video.error` がないことを確認する。
3. 添付URLを直接開いた場合だけ再生できたときは、確認できた範囲と、PR本文のプレーヤーを確認できなかった具体的な理由をPRの検証欄に記録する。URLの取得や埋め込みHTMLの確認だけで再生済みとは扱わない。

以下はPlaywrightとChromiumで公開PRを確認する例。依存関係をインストール済みのリポジトリルートで、`PR_NUMBER` と `VIDEO_COUNT` を対象のPR番号と本文の動画本数に置き換える。Chromiumが未導入なら `bunx playwright install chromium` で準備する。認証が必要なPRでは閲覧権限のあるブラウザーコンテキストで同じ確認を行う。

```sh
PR_URL=https://github.com/HikariTakahashi/tokiwagi-ui/pull/PR_NUMBER VIDEO_COUNT=1 node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const { PR_URL, VIDEO_COUNT } = process.env;
const count = Number(VIDEO_COUNT);
assert.ok(Number.isInteger(count) && count > 0, 'VIDEO_COUNT に動画本数を指定してください');

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  const response = await page.goto(PR_URL, { waitUntil: 'domcontentloaded', timeout: 20_000 });
  assert.ok(response?.ok() && page.url() === PR_URL,
    `PRを開けませんでした（HTTP ${response?.status() ?? '不明'}）`);

  const videos = page.locator('.js-command-palette-pull-body .markdown-body video');
  await expect(videos).toHaveCount(count, { timeout: 15_000 });
  for (const [index, video] of (await videos.all()).entries()) {
    const details = video.locator('xpath=ancestor::details[1]');
    if (await details.count() && (await details.getAttribute('open')) === null) {
      await details.locator(':scope > summary').click();
    }
    await expect(video).toBeVisible();

    const result = await video.evaluate(async (player) => {
      const before = player.currentTime;
      player.muted = true;
      let started = false;
      let playError;
      player.play().then(
        () => { started = true; },
        (error) => { playError = error; },
      );
      const deadline = performance.now() + 15_000;
      while (performance.now() < deadline) {
        if (playError) throw playError;
        if (player.error) throw new Error(`動画の再生エラー（code=${player.error.code}）`);
        if (started && !player.seeking && player.currentTime > before) {
          return { before, after: player.currentTime, error: null };
        }
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      throw new Error('15秒以内に動画の再生位置が進みませんでした');
    });
    console.log(JSON.stringify({ video: index + 1, ...result }));
  }
} finally {
  await browser.close();
}
JS
```

GitHubのDOMが変わった場合は、会話ページのDOMでPR本文の範囲を特定してセレクターを調整する。

## 完了確認と失敗時の対応

- 投稿後にPR・Issue・コメントを読み戻し、指定位置にGitHubの添付URLが入り、元の本文が保たれていることを確認する。
- PR本文の添付画像は、原則としてCLI/APIで次の2点を確認する。
  1. `gh api repos/HikariTakahashi/tokiwagi-ui/pulls/PR_NUMBER -H 'Accept: application/vnd.github.full+json'` などで `body` と `body_html` を取得する。「添付ファイル」欄の指定位置に、予定した画像がすべて `<img>` として埋め込まれ、代替テキストが合っていることを確認する。
  2. 各画像の添付URLを `curl --fail --location` などで取得し、画像として正常にデコードできることを確認する。HTTPの成功応答に加え、画像デコーダーでファイルを開き、形式と寸法を確認する。
- PR本文の添付画像をブラウザーで確認するのは、配置や見切れなど実際の画面での見え方まで確認する必要がある場合に限る。PR本文の添付動画は上記のヘッドレスブラウザー手順で確認する。Issue・コメントの添付画像の表示と、添付動画のプレーヤー表示・再生はブラウザーで確認する。
- 複数ファイルの一部だけ成功した場合、終了コードが非ゼロでも本文は成功分で更新されることがある。再試行前に本文と添付を確認し、失敗分だけを追加して重複を防ぐ。
- UI変更の撮影・添付・添付後の表示確認のいずれかを実施できない場合は、該当項目と理由を PR に記載する。
- 完了時は対象PR・Issue・コメントのリンクと添付した素材を報告する。チャットにも画像を表示する場合は実在する絶対パスのMarkdown画像リンクを使う。

仕様が変わる可能性があるため、不明点は[GitHub CLIの公式添付手順](https://docs.github.com/en/github-cli/github-cli/attaching-files-with-github-cli)と使用版のヘルプで確認する。
