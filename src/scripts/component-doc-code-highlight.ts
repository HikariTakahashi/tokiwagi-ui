import { StateEffect, type Extension, type Text } from '@codemirror/state';
import { Decoration, ViewPlugin, type EditorView, type ViewUpdate } from '@codemirror/view';
import { createHighlighterCore, getTokenStyleObject, stringifyTokenStyle, type HighlighterCore } from 'shiki/core';
import { createOnigurumaEngine } from 'shiki/engine/oniguruma';
import { docCodeLanguages, docCodeTheme, maxLiveCodeLength } from '../lib/component-doc-code';
import type { DocFramework } from '../lib/component-doc-examples';

const loadLanguage = {
  astro: () => import('shiki/langs/astro.mjs'),
  react: () => import('shiki/langs/tsx.mjs'),
  vue: () => import('shiki/langs/vue.mjs'),
};
const refreshHighlight = StateEffect.define<null>();
const extensions = new Map<DocFramework, Promise<Extension>>();
let highlighter: Promise<HighlighterCore> | undefined;

function highlightExtension(shiki: HighlighterCore, framework: DocFramework): Extension {
  function highlight(doc: Text) {
    const source = doc.sliceString(0, maxLiveCodeLength);
    const tokens = shiki.codeToTokensBase(source, { lang: docCodeLanguages[framework], theme: docCodeTheme });
    const marks = tokens.flatMap(line => line.flatMap(token => {
      if (!token.content.length) return [];
      const style = stringifyTokenStyle(token.htmlStyle ?? getTokenStyleObject(token));
      return Decoration.mark({ attributes: { style } }).range(token.offset, token.offset + token.content.length);
    }));
    return Decoration.set(marks);
  }

  return ViewPlugin.fromClass(class {
    decorations;
    private timer: number | undefined;

    constructor(view: EditorView) {
      this.decorations = highlight(view.state.doc);
    }

    update(update: ViewUpdate) {
      if (update.docChanged) {
        this.decorations = this.decorations.map(update.changes);
        this.timer ??= window.setTimeout(() => {
          this.timer = undefined;
          update.view.dispatch({ effects: refreshHighlight.of(null) });
        }, 80);
      }
      if (update.transactions.some(transaction => transaction.effects.some(effect => effect.is(refreshHighlight)))) {
        this.decorations = highlight(update.state.doc);
      }
    }

    destroy() {
      window.clearTimeout(this.timer);
    }
  }, { decorations: plugin => plugin.decorations });
}

export function loadComponentDocHighlighting(framework: DocFramework): Promise<Extension> {
  const loaded = extensions.get(framework);
  if (loaded) return loaded;

  highlighter ??= createHighlighterCore({
    themes: [import('shiki/themes/github-light.mjs')],
    langs: [],
    engine: createOnigurumaEngine(import('shiki/wasm')),
  }).catch(error => {
    highlighter = undefined;
    throw error;
  });
  const ready = Promise.all([highlighter, loadLanguage[framework]()]).then(async ([shiki, grammar]) => {
    await shiki.loadLanguage(grammar.default);
    return highlightExtension(shiki, framework);
  }).catch(error => {
    extensions.delete(framework);
    throw error;
  });
  extensions.set(framework, ready);
  return ready;
}
