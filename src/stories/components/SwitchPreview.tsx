import { useLayoutEffect, useMemo, useRef } from 'react';
import { switchState, type SwitchTone } from '../../lib/switch';

export type SwitchPreviewOptions = {
  component: 'TSwitch';
  checked: boolean;
  label: string;
  description: string;
  error: string;
  tone: SwitchTone;
  disabled: boolean;
  required: boolean;
  onCheckedChange?: (checked: boolean) => void;
};

// Controlsの変更でネイティブ入力を差し替えず、フォーカスを保持する。
export function AstroSwitchPreview({ html, options, id }: {
  html: string;
  options: SwitchPreviewOptions;
  id: string;
}) {
  const host = useRef<HTMLSpanElement>(null);
  const markup = useMemo(() => ({ __html: html }), [html]);
  useLayoutEffect(() => {
    const root = host.current!;
    const input = root.querySelector('input')!;
    const label = root.querySelector('label')!;
    const name = root.querySelector<HTMLElement>('.tkw-switch-field__name')!;
    const description = root.querySelector<HTMLElement>('.tkw-switch-field__description')!;
    const error = root.querySelector<HTMLElement>('.tkw-switch-field__error')!;
    const track = root.querySelector<HTMLElement>('.tkw-switch__track')!;
    const state = switchState(id, options, options.checked);

    input.id = label.htmlFor = id;
    input.checked = options.checked;
    input.disabled = options.disabled;
    input.required = options.required;
    track.dataset.tone = state.tone;
    name.textContent = options.label;
    name.hidden = !options.label;
    if (options.label.trim()) input.removeAttribute('aria-label');
    else input.setAttribute('aria-label', '通知を受け取る');
    description.textContent = options.description;
    description.id = state.descriptionId ?? '';
    description.hidden = !options.description;
    error.textContent = options.error ? `エラー：${options.error}` : '';
    error.id = state.errorId ?? '';
    error.hidden = !options.error;
    if (state.describedBy) input.setAttribute('aria-describedby', state.describedBy);
    else input.removeAttribute('aria-describedby');
    if (options.error) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');

    const change = () => options.onCheckedChange?.(input.checked);
    input.addEventListener('change', change);
    return () => input.removeEventListener('change', change);
  }, [html, id, options]);

  return <span ref={host} style={{ display: 'inline-flex' }} dangerouslySetInnerHTML={markup} />;
}
