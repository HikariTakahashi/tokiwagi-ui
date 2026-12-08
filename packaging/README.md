# Tokiwagi UI

Tokiwagi UI は、React・Vue・Astro で使える UI コンポーネント、汎用アイコン、CSS トークンを提供します。

```sh
npm install tokiwagi-ui@beta
```

| 利用環境 | 読み込み口 |
| --- | --- |
| React 18 または 19 | `tokiwagi-ui/react` |
| Vue 3.5 以上（4 未満） | `tokiwagi-ui/vue` |
| Astro 7.4.13 以上（7 系）、Node.js 22.23.4 以上 | `tokiwagi-ui/astro` |

利用するフレームワークはアプリ側にインストールします。TypeScript では `moduleResolution: "bundler"` に対応した設定を使います。

```tsx
import { TButton, TIcon } from 'tokiwagi-ui/react';
import 'tokiwagi-ui/button.css';

export function SaveButton() {
  return <TButton size="sm"><TIcon name="check" size={20} /> 保存</TButton>;
}
```

```vue
<script setup lang="ts">
import { TButton } from 'tokiwagi-ui/vue';
import 'tokiwagi-ui/button.css';
</script>

<template><TButton size="sm" leading-icon="check">保存</TButton></template>
```

```astro
---
import { TButton } from 'tokiwagi-ui/astro';
import 'tokiwagi-ui/button.css';
---

<TButton size="sm" leadingIcon="check">保存</TButton>
```

CSS は使う部品に合わせてアプリで一度読み込みます。単独で使う色・フォントのトークンは `tokiwagi-ui/tokens/colors.css` や `tokiwagi-ui/tokens/typography.css` から読み込めます。

コンポーネントの API とサンプルは [利用ガイド](https://github.com/HikariTakahashi/tokiwagi-ui/wiki/Usage) を参照してください。

## ライセンス

同梱のコンポーネント、汎用アイコン、CSS は MIT License の対象です。著作権表示とライセンスの全文は `LICENSE` を参照してください。TCheckbox で使用する Feather 由来の Lucide `check` の MIT 通知は `src/styles/assets/tcheckbox-check.LICENSE` に収録しています。ロゴ、`TLogo`、`TBrand` はベータ版の配布対象外です。
