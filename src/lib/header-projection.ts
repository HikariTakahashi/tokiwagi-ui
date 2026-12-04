import rowStyles from '../styles/header-scroll.css?raw';
import { headerSectionPositions } from './header';
import { groupHeaderSections, headerRowLabel, observeHeaderBreakpoint, type HeaderBreakpoint, type HeaderRowLabels } from './header-rows';

function placeChildren(parent: Element, children: Element[]) {
  children.forEach((child, index) => {
    const current = parent.children[index];
    if (current !== child) parent.insertBefore(child, current ?? null);
  });
}

export function projectHeaderSections(host: HTMLElement) {
  const document = host.ownerDocument;
  const view = document.defaultView;
  if (!view || typeof view.matchMedia !== 'function' || typeof host.attachShadow !== 'function') return;

  let initialFocus = document.activeElement;
  const shadow = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = rowStyles + '\nslot { display: contents; }';
  const viewport = document.createElement('div');
  shadow.replaceChildren(style, viewport);
  host.setAttribute('data-tkw-header-projected', '');

  // React・Vueが管理するDOMは同じ親に残し、スクロール領域間でslotを移す。
  const slots = new WeakMap<Element, HTMLSlotElement>();
  const regions = new Map<number, HTMLDivElement>();
  let slotId = 0;
  let breakpoint: HeaderBreakpoint = 'base';
  let scrollLabel: string | undefined;
  let rowLabels: HeaderRowLabels | undefined;
  let initialized = false;

  function arrange() {
    const active = initialFocus ?? document.activeElement;
    initialFocus = null;
    const activeRegion = shadow.activeElement;
    const sections = Array.from(host.children).flatMap(child => {
      const values = child.getAttribute('data-tkw-header-rows');
      if (!values) return [];
      const [base, sm, lg] = values.split(',').map(Number) as [number, number, number];
      const position = headerSectionPositions.find(value => value === child.getAttribute('data-position'));
      let slot = slots.get(child);
      if (!slot) {
        slot = document.createElement('slot');
        slot.name = 'section-' + ++slotId;
        child.setAttribute('slot', slot.name);
        slots.set(child, slot);
      }
      const order = Number(child.getAttribute('data-tkw-header-order'));
      return [{ content: slot, row: { base, sm, lg }, position, order }];
    });
    const rows = groupHeaderSections(sections, breakpoint).map(({ row, contents }) => {
      let region = regions.get(row);
      if (!region) {
        region = document.createElement('div');
        region.className = 'tkw-header__scroll';
        region.dataset.tkwHeaderRow = String(row);
        region.setAttribute('role', 'region');
        region.tabIndex = 0;
        const content = document.createElement('div');
        content.className = 'tkw-header__content';
        region.append(content);
        regions.set(row, region);
      }
      region.setAttribute('aria-label', headerRowLabel(row, scrollLabel, rowLabels));
      return { region, contents };
    });
    placeChildren(viewport, rows.map(row => row.region));
    for (const { region, contents } of rows) placeChildren(region.firstElementChild!, contents);
    for (const { region, contents } of rows) {
      const content = region.firstElementChild!;
      while (content.children.length > contents.length) content.lastElementChild!.remove();
    }
    for (const [row, region] of regions) {
      if (rows.some(item => item.region === region)) continue;
      region.remove();
      regions.delete(row);
    }
    if (active && 'focus' in active && typeof active.focus === 'function'
      && host.contains(active) && document.activeElement !== active) {
      active.focus({ preventScroll: true });
    } else if (activeRegion && shadow.activeElement !== activeRegion) {
      const region = rows.find(item => item.region === activeRegion)?.region ?? rows[0]?.region;
      region?.focus({ preventScroll: true });
    }
  }

  const disconnect = observeHeaderBreakpoint(view, value => {
    breakpoint = value;
    if (initialized) arrange();
  });
  return {
    update(label: string | undefined, labels: HeaderRowLabels | undefined) {
      scrollLabel = label;
      rowLabels = labels;
      initialized = true;
      arrange();
    },
    disconnect,
  };
}
