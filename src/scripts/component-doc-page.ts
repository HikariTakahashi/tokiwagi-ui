import { writeClipboard } from '../lib/clipboard';

const frameworkKey = 'tokiwagi-ui:component-doc-framework';

export function initializeComponentDocPage(document: Document) {
  const page = document.querySelector<HTMLElement>('[data-component-doc]');
  const frameworkGroup = page?.querySelector<HTMLElement>('[data-doc-frameworks]');
  if (!page || !frameworkGroup) return;

  const choices = [...frameworkGroup.querySelectorAll<HTMLButtonElement>('[data-doc-framework]')];
  const snippets = [...page.querySelectorAll<HTMLElement>('[data-doc-snippet]')];
  const copyButtons = [...page.querySelectorAll<HTMLButtonElement>('[data-doc-copy]')];
  const copyMessages = page.querySelectorAll('[data-doc-copy-feedback]');
  const sidebar = document.querySelector('.component-doc-sidebar');
  const activeLink = sidebar?.querySelector('a[aria-current="page"]');
  if (sidebar && activeLink) {
    const offset = activeLink.getBoundingClientRect().bottom - sidebar.getBoundingClientRect().bottom + 8;
    sidebar.scrollTop += Math.max(0, offset);
  }

  let revision = 0;

  function selectFramework(value: string) {
    if (!choices.some(choice => choice.dataset.docFramework === value)) return;
    revision++;
    for (const choice of choices) choice.setAttribute('aria-pressed', String(choice.dataset.docFramework === value));
    for (const snippet of snippets) snippet.hidden = snippet.dataset.docSnippet !== value;
    for (const button of copyButtons) button.textContent = 'コピー';
    for (const feedback of copyMessages) feedback.textContent = '';
  }

  try {
    selectFramework(sessionStorage.getItem(frameworkKey) ?? 'astro');
  } catch {
    // 保存領域が無効でもページ内の切り替えは使える。
  }
  frameworkGroup.hidden = false;

  for (const choice of choices) {
    choice.addEventListener('click', () => {
      const value = choice.dataset.docFramework!;
      selectFramework(value);
      try { sessionStorage.setItem(frameworkKey, value); } catch { /* 利用できるときだけ記憶する。 */ }
    });
  }

  for (const button of copyButtons) {
    const panel = button.closest<HTMLElement>('[data-doc-code]')!;
    const feedback = panel.querySelector('[data-doc-copy-feedback]')!;
    const currentSource = () => panel.querySelector('[data-doc-snippet]:not([hidden]) pre code')?.textContent;
    let attempt = 0;
    button.hidden = false;
    button.addEventListener('click', async () => {
      const source = currentSource();
      if (source === undefined || source === null) return;
      const currentRevision = revision;
      const currentAttempt = ++attempt;
      const copied = await writeClipboard(source);
      if (currentRevision !== revision || currentAttempt !== attempt || currentSource() !== source) return;
      button.textContent = copied ? 'コピー済み' : 'コピーできませんでした';
      feedback.textContent = copied ? 'コードをコピーしました' : 'コードをコピーできませんでした';
    });
  }

  for (const preview of page.querySelectorAll<HTMLElement>('[data-doc-preview]')) {
    const feedback = preview.querySelector('[data-demo-feedback]');
    if (!feedback) continue;
    preview.addEventListener('click', event => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>('button:not(:disabled)');
      if (!button) return;
      feedback.textContent = button.textContent?.trim() === '追加' ? '追加しました' : '保存しました';
    });
  }
}
