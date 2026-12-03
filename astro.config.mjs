import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import { astroDocPreview } from './scripts/astro-doc-preview.mjs';

export default defineConfig({
  output: 'static',
  vite: { plugins: [tailwindcss(), astroDocPreview()] },
  // VS Codeのポート転送先と揃え、localhostがIPv6だけに解決される環境でも接続できるようにする。
  server: { host: '127.0.0.1', port: 4321 },
  devToolbar: { enabled: false },
});
