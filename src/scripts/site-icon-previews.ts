import type { IconSize } from '../astro/TIconProps';
import { sitePath } from '../lib/site-links';

const previewsBySize = new Map<IconSize, Promise<Map<string, SVGSVGElement>>>();

export function loadSiteIconPreviews(size: IconSize) {
  const cached = previewsBySize.get(size);
  if (cached) return cached;

  const request = fetch(sitePath(`/components/ticon/previews/${size}/`)).then(async response => {
    if (!response.ok) throw new Error('アイコン見本を取得できませんでした');
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const previews = new Map<string, SVGSVGElement>();
    for (const template of page.querySelectorAll<HTMLTemplateElement>('template[data-icon-preview]')) {
      const name = template.dataset.iconPreview!;
      const svg = template.content.querySelector('svg');
      if (!svg || svg.getAttribute('width') !== String(size) || svg.getAttribute('height') !== String(size) || previews.has(name)) {
        throw new Error('アイコン見本の内容が不正です');
      }
      previews.set(name, svg);
    }
    if (!previews.size) throw new Error('アイコン見本がありません');
    return previews;
  }).catch(error => {
    previewsBySize.delete(size);
    throw error;
  });
  previewsBySize.set(size, request);
  return request;
}
