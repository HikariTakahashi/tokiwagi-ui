export * from '@astrojs/runtime/compiler-runtime';

// プレビューの操作はクライアント側で初期化するため、Astroのスクリプトタグは描画しない。
export function renderScript() {
  return '';
}
