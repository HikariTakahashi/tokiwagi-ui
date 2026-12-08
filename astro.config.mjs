import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import { astroDocPreview } from './scripts/astro-doc-preview.mjs';

const publicUrl = process.env.PUBLIC_TOKIWAGI_SITE_URL;
const publicSite = publicUrl ? new URL(publicUrl) : undefined;

export default defineConfig({
  output: 'static',
  site: publicSite?.origin,
  base: publicSite?.pathname,
  vite: { plugins: [tailwindcss(), astroDocPreview()] },
  // VS Codeのポート転送先と揃え、localhostがIPv6だけに解決される環境でも接続できるようにする。
  server: { host: '127.0.0.1', port: 4321 },
  devToolbar: { enabled: false },
});
