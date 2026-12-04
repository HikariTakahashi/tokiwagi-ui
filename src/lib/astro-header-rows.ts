import { headerSectionPositions, type HeaderSectionPosition } from './header';
import {
  firstHeaderRow, groupHeaderSections, headerRowLabel, observeHeaderBreakpoint, resolveHeaderRow,
  type HeaderBreakpoint, type HeaderRowLabels,
} from './header-rows';

export function astroHeaderPlacement(specification?: string, positionValue?: string) {
  const position = headerSectionPositions.find(position => position === positionValue) as HeaderSectionPosition | undefined;
  const [base, sm, lg] = specification?.split(',').map(Number) ?? [];
  return { position, row: base === undefined ? firstHeaderRow : resolveHeaderRow({ base, sm, lg }) };
}

export function registerAstroHeaderRows() {
  const tag = 'tkw-header-rows-controller';
  if (customElements.get(tag)) return;
  customElements.define(tag, class extends HTMLElement {
    private unsubscribe?: () => void;

    connectedCallback() {
      const header = this.parentElement;
      const view = this.ownerDocument.defaultView;
      if (!header || !view || typeof view.matchMedia !== 'function') return;
      const labels = this.dataset.rowLabels ? JSON.parse(this.dataset.rowLabels) as HeaderRowLabels : undefined;
      this.unsubscribe = observeHeaderBreakpoint(view, breakpoint => this.arrange(header, breakpoint, labels));
    }

    disconnectedCallback() {
      this.unsubscribe?.();
      this.unsubscribe = undefined;
    }

    private arrange(header: HTMLElement, breakpoint: HeaderBreakpoint, labels?: HeaderRowLabels) {
      const document = this.ownerDocument;
      const existing = new Map(Array.from(header.querySelectorAll<HTMLElement>(':scope > [data-tkw-header-row]'),
        element => [Number(element.dataset.tkwHeaderRow), element]));
      const sections = Array.from(existing.values()).flatMap(region =>
        Array.from(region.firstElementChild?.childNodes ?? []).flatMap(content => {
          if (content.nodeType === Node.TEXT_NODE && !content.textContent?.trim()) return [];
          const element = content instanceof HTMLElement ? content : undefined;
          const { tkwHeaderRows, position, tkwHeaderOrder } = element?.dataset ?? {};
          return [{ content, ...astroHeaderPlacement(tkwHeaderRows, position),
            order: tkwHeaderOrder === undefined ? undefined : Number(tkwHeaderOrder) }];
        }));
      const active = document.activeElement;
      let anchor: HTMLElement = this;
      for (const { row, contents } of groupHeaderSections(sections, breakpoint).reverse()) {
        let region = existing.get(row);
        if (!region) {
          region = document.createElement('div');
          region.className = 'tkw-header__scroll';
          region.dataset.tkwHeaderRow = String(row);
          region.tabIndex = 0;
          region.setAttribute('role', 'region');
          const content = document.createElement('div');
          content.className = 'tkw-header__content';
          region.append(content);
        }
        region.setAttribute('aria-label', headerRowLabel(row, this.dataset.scrollLabel, labels));
        if (region.parentElement !== header || region.nextElementSibling !== anchor) header.insertBefore(region, anchor);
        const content = region.firstElementChild!;
        let next: ChildNode | null = null;
        for (const node of [...contents].reverse()) {
          if (node.parentNode !== content || node.nextSibling !== next) content.insertBefore(node, next);
          next = node;
        }
        anchor = region;
        existing.delete(row);
      }
      for (const region of existing.values()) {
        region.remove();
        if (active === region) anchor.focus({ preventScroll: true });
      }
      if (active instanceof HTMLElement && header.contains(active) && document.activeElement !== active) {
        active.focus({ preventScroll: true });
      }
    }
  });
}
