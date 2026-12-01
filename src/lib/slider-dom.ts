import { sliderDescription, sliderPercent, sliderValueView } from './slider';

function setAttribute(target: HTMLElement, name: string, value: string | undefined) {
  if (value === undefined) target.removeAttribute(name);
  else if (target.getAttribute(name) !== value) target.setAttribute(name, value);
}

function updateSliderValue(root: HTMLElement, input: HTMLInputElement) {
  const { unit, validationMin, validationMax, error, descriptionIds, invalid } = root.dataset;
  const { text, ariaValueText, message } = sliderValueView(input.valueAsNumber, {
    unit, error,
    validationMin: validationMin === undefined ? undefined : Number(validationMin),
    validationMax: validationMax === undefined ? undefined : Number(validationMax),
  });
  const output = root.querySelector<HTMLOutputElement>('output')!;
  const rail = root.querySelector<HTMLElement>('.tkw-slider__rail')!;
  const feedback = root.querySelector<HTMLElement>('.tkw-slider__error')!;
  const position = sliderPercent(input.valueAsNumber, Number(input.min), Number(input.max));
  rail.style.setProperty('--tkw-slider-fraction', String(position / 100));
  if (output.value !== text) output.value = text;
  if (message && feedback.textContent !== message) feedback.textContent = message;
  feedback.hidden = !message;
  setAttribute(input, 'aria-valuetext', ariaValueText);
  setAttribute(input, 'aria-invalid', message ? 'true' : invalid);
  setAttribute(input, 'aria-describedby', sliderDescription(descriptionIds, message ? feedback.id : undefined));
}

// 幅が足りない場合は、重なる数値だけを次の行へ移す。
function layoutSliderLabels(root: HTMLElement) {
  const rail = root.querySelector<HTMLElement>('.tkw-slider__rail')!;
  const width = rail.clientWidth;
  if (!width) return;

  const size = root.ownerDocument.defaultView?.getComputedStyle(root).getPropertyValue('--tkw-slider-thumb-size') ?? '';
  const thumbRadius = Number.parseFloat(size) / 2 || 12;
  const rows: Array<Array<{ start: number; end: number }>> = [];
  for (const label of root.querySelectorAll<HTMLElement>('[data-slider-label]:not([hidden])')) {
    const labelWidth = label.offsetWidth;
    const fraction = Number(label.dataset.position) / 100;
    const center = thumbRadius + (width - 2 * thumbRadius) * fraction;
    const start = fraction === 0 ? 0 : fraction === 1 ? Math.max(0, width - labelWidth)
      : Math.max(0, Math.min(center - labelWidth / 2, width - labelWidth));
    const end = start + labelWidth;
    let row = rows.findIndex(entries => entries.every(entry => end + 8 <= entry.start || start >= entry.end + 8));
    if (row === -1) row = rows.push([]) - 1;
    rows[row]!.push({ start, end });
    label.style.setProperty('--tkw-slider-label-start', `${start}px`);
    label.style.setProperty('--tkw-slider-label-shift', '0%');
    label.style.setProperty('--tkw-slider-label-row', String(row + 1));
  }
}

export function updateSlider(root: HTMLElement) {
  const input = root.querySelector('input')!;
  updateSliderValue(root, input);
  layoutSliderLabels(root);
}

export function connectSlider(root: HTMLElement, controlledValue?: () => number | undefined): () => void {
  const input = root.querySelector('input')!;
  const scope = root.getRootNode();
  let connected = true;
  const sync = () => { if (connected) updateSliderValue(root, input); };
  const onInput = () => {
    sync();
    // ReactとVueが制御値を確定した後にも、ネイティブ入力と表示を揃える。
    queueMicrotask(sync);
  };
  const onReset = (event: Event) => {
    if (event.target !== input.form) return;
    queueMicrotask(() => {
      if (!connected || event.defaultPrevented) return;
      const value = controlledValue?.();
      if (value !== undefined) input.valueAsNumber = value;
      sync();
    });
  };
  input.addEventListener('input', onInput);
  input.addEventListener('change', onInput);
  scope.addEventListener('reset', onReset, true);
  const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => layoutSliderLabels(root));
  observer?.observe(root.querySelector('.tkw-slider__rail')!);
  updateSlider(root);
  return () => {
    connected = false;
    observer?.disconnect();
    input.removeEventListener('input', onInput);
    input.removeEventListener('change', onInput);
    scope.removeEventListener('reset', onReset, true);
  };
}
