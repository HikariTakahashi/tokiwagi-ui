import type { Extension } from '@codemirror/state';
import { EditorView, minimalSetup } from 'codemirror';
import { LiveCodeError, maxLiveCodeLength } from '../lib/component-doc-code';
import type { DocFramework } from '../lib/component-doc-examples';
import { loadComponentDocHighlighting } from './component-doc-code-highlight';

type Draft = { source: string; valid?: string };
type Drafts = Partial<Record<DocFramework, Draft>>;

function storedDrafts(key: string): Drafts {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? '{}') as Drafts;
    return Object.fromEntries(['astro', 'react', 'vue'].flatMap(framework => {
      const draft = value?.[framework as DocFramework];
      if (typeof draft?.source !== 'string' || draft.source.length > maxLiveCodeLength) return [];
      const valid = typeof draft.valid === 'string' && draft.valid.length <= maxLiveCodeLength ? draft.valid : undefined;
      return [[framework, { source: draft.source, valid }]];
    }));
  } catch {
    return {};
  }
}

function saveDrafts(key: string, drafts: Drafts) {
  try {
    const allowed = Object.fromEntries(Object.entries(drafts).filter(([, draft]) =>
      draft.source.length <= maxLiveCodeLength));
    if (Object.keys(allowed).length) sessionStorage.setItem(key, JSON.stringify(allowed));
    else sessionStorage.removeItem(key);
  } catch {
    // 保存領域が利用できない場合も編集中のコードは保持する。
  }
}

function errorMessage(source: string, error: unknown) {
  if (!(error instanceof LiveCodeError)) return 'プレビューを更新できませんでした。編集を続けるか、初期コードに戻してください。';
  const prefix = source.slice(0, error.offset);
  const line = prefix.split('\n').length;
  const column = prefix.length - prefix.lastIndexOf('\n');
  return line + '行目・' + column + '列目　' + error.message;
}

export function createComponentDocLiveEditor(section: HTMLElement, initialFramework: DocFramework, key: string) {
  const panel = section.querySelector<HTMLElement>('[data-doc-code]')!;
  const host = panel.querySelector<HTMLElement>('[data-doc-editor-host]')!;
  const reset = panel.querySelector<HTMLButtonElement>('[data-doc-reset]')!;
  const message = panel.querySelector<HTMLElement>('[data-doc-edit-message]')!;
  const copy = panel.querySelector<HTMLButtonElement>('[data-doc-copy]')!;
  const copied = panel.querySelector<HTMLElement>('[data-doc-copy-feedback]')!;
  const original = section.querySelector<HTMLElement>('[data-doc-preview-original]')!;
  const live = section.querySelector<HTMLElement>('[data-doc-preview-live]')!;
  const feedback = section.querySelector('[data-demo-feedback]');
  const sources = new Map([...panel.querySelectorAll<HTMLElement>('[data-doc-snippet]')].map(snippet =>
    [snippet.dataset.docSnippet as DocFramework, snippet.querySelector('pre code')!.textContent ?? '']));
  const drafts = storedDrafts(key);
  const states = new Map<DocFramework, EditorView['state']>();
  let framework = initialFramework;
  let editor: EditorView | undefined;
  let loading = false;
  let revision = 0;
  let timer: number | undefined;
  let disposePreview: (() => void) | undefined;

  function showOriginal() {
    disposePreview?.();
    disposePreview = undefined;
    live.replaceChildren();
    live.hidden = true;
    original.hidden = false;
  }

  function setMessage(text: string) {
    message.hidden = !text;
    message.textContent = text;
    editor?.contentDOM.setAttribute('aria-invalid', String(Boolean(text)));
  }

  function updateCodeActions(source: string) {
    panel.dataset.docCurrentSource = source;
    reset.disabled = source === sources.get(framework);
    copy.textContent = 'コピー';
    copied.textContent = '';
  }

  async function render(source: string, request: number, reportError = true) {
    try {
      if (source === sources.get(framework)) {
        if (request !== revision) return;
        showOriginal();
      } else {
        const [{ parseComponentDocCode }, { prepareDocPreview }] = await Promise.all([
          import('../lib/component-doc-live-code'),
          import('./component-doc-live-preview'),
        ]);
        if (request !== revision) return;
        const nodes = parseComponentDocCode(source, framework, section.dataset.docCss);
        const { fragment, dispose } = await prepareDocPreview(section, original, nodes, framework);
        if (request !== revision) {
          dispose();
          return;
        }
        disposePreview?.();
        disposePreview = dispose;
        live.replaceChildren(fragment);
        live.hidden = false;
        original.hidden = true;
      }
      if (feedback) feedback.textContent = '';
      if (reportError) {
        setMessage('');
        const draft = drafts[framework];
        if (draft?.source === source) {
          draft.valid = source;
          saveDrafts(key, drafts);
        }
      }
    } catch (error) {
      if (request === revision && reportError) setMessage(errorMessage(source, error));
    }
  }

  function schedule(source: string) {
    window.clearTimeout(timer);
    const request = ++revision;
    timer = window.setTimeout(() => { void render(source, request); }, 240);
  }

  function changed(source: string) {
    window.clearTimeout(timer);
    revision++;
    const initial = sources.get(framework)!;
    if (source === initial) delete drafts[framework];
    else drafts[framework] = { source, valid: drafts[framework]?.valid };
    saveDrafts(key, drafts);
    updateCodeActions(source);
    if (!editor?.composing) schedule(source);
  }

  function extensions(highlight: Extension) {
    return [
      minimalSetup,
      highlight,
      EditorView.contentAttributes.of({
        'aria-label': host.getAttribute('aria-label')!, 'aria-describedby': message.id, 'aria-invalid': 'false', spellcheck: 'false',
      }),
      EditorView.updateListener.of(update => {
        if (update.docChanged) changed(update.state.doc.toString());
      }),
      EditorView.domEventHandlers({
        compositionend: (_event, view) => { schedule(view.state.doc.toString()); },
      }),
    ];
  }

  async function restore(source: string) {
    const request = ++revision;
    const valid = drafts[framework]?.valid;
    if (valid && valid !== source) await render(valid, request, false);
    if (request === revision) await render(source, request);
  }

  async function setFramework(next: DocFramework) {
    if (framework === next && (editor || loading)) return;
    window.clearTimeout(timer);
    const request = ++revision;
    if (editor) {
      states.set(framework, editor.state);
      editor.destroy();
      editor = undefined;
    }
    framework = next;
    loading = true;
    showOriginal();
    setMessage('');
    delete panel.dataset.docCurrentSource;
    delete panel.dataset.docEditing;
    host.hidden = true;
    reset.hidden = true;

    try {
      const highlight = await loadComponentDocHighlighting(next);
      if (request !== revision) return;
      const state = states.get(next);
      const source = state?.doc.toString() ?? drafts[next]?.source ?? sources.get(next)!;
      editor = new EditorView(state
        ? { parent: host, state }
        : { parent: host, doc: source, extensions: extensions(highlight) });
      panel.dataset.docEditing = '';
      host.hidden = false;
      reset.hidden = false;
      updateCodeActions(source);
      loading = false;
      void restore(source);
    } catch {
      if (request !== revision) return;
      loading = false;
      setMessage('コードの色分けを読み込めませんでした。フレームワークを選び直してください。');
    }
  }

  reset.addEventListener('click', () => {
    if (!editor) return;
    const initial = sources.get(framework)!;
    editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: initial } });
    window.clearTimeout(timer);
    void render(initial, ++revision);
    editor.focus();
  });

  void setFramework(initialFramework);
  return { setFramework };
}
