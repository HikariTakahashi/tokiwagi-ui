import { useLayoutEffect, useMemo, useRef } from 'react';
import { h } from 'vue';
import { TRadio as ReactRadio, TRadioGroup as ReactRadioGroup } from 'tokiwagi-ui/react';
import { TRadio as VueRadio, TRadioGroup as VueRadioGroup } from 'tokiwagi-ui/vue';
import { radioGroupState, radioSelection, radioState } from '../../lib/radio';
import { radioExampleOptions, radioPreviewValues, type RadioGroupPreviewOptions, type RadioPreviewOptions } from '../radio-preview';

export type RadioStories = RadioPreviewOptions | RadioGroupPreviewOptions;

function standaloneProps({ label, description, error, tone, disabled, required }: RadioPreviewOptions, name: string) {
  return { name, value: 'monday', label: label.trim() ? label : '月曜日', description, error, tone, disabled, required };
}

function groupProps({ label, description, error, orientation, tone, disabled, required, disableSaturday }: RadioGroupPreviewOptions, name: string) {
  return { name, label: label.trim() ? label : '週の開始曜日', description, error, orientation, tone, disabled, required,
    options: radioExampleOptions(disableSaturday) };
}

function reportValue(args: RadioGroupPreviewOptions, value: string) {
  const option = radioPreviewValues.find(candidate => candidate === value);
  if (option !== undefined) args.onValueChange?.(option);
}

export function ReactRadioPreview({ args, name }: { args: RadioStories; name: string }) {
  if (args.component === 'TRadioGroup') {
    return <ReactRadioGroup {...groupProps(args, name)} value={args.value === 'unset' ? null : args.value}
      onValueChange={value => reportValue(args, value)} />;
  }

  return <fieldset className="tkw-radio-group">
    <legend className="tkw-radio-group__label">週の開始曜日</legend>
    <div className="tkw-radio-group__options">
      <ReactRadio {...standaloneProps(args, name)} checked={args.checked}
        onChange={event => args.onCheckedChange?.(event.currentTarget.checked)} />
      <label className="tkw-radio-field__label">
        <input type="radio" name={name} value="sunday" required={args.required} checked={!args.checked} onChange={() => args.onCheckedChange?.(false)} />
        日曜日
      </label>
    </div>
  </fieldset>;
}

export function vueRadioPreview(args: RadioStories, name: string) {
  if (args.component === 'TRadioGroup') {
    return h(VueRadioGroup, { ...groupProps(args, name), modelValue: args.value === 'unset' ? null : args.value,
      'onUpdate:modelValue': value => reportValue(args, value) });
  }

  return h('fieldset', { class: 'tkw-radio-group' }, [
    h('legend', { class: 'tkw-radio-group__label' }, '週の開始曜日'),
    h('div', { class: 'tkw-radio-group__options' }, [
      h(VueRadio, { ...standaloneProps(args, name), modelValue: args.checked, 'onUpdate:modelValue': args.onCheckedChange }),
      h('label', { class: 'tkw-radio-field__label' }, [
        h('input', { type: 'radio', name, value: 'sunday', required: args.required, checked: !args.checked, onChange: () => args.onCheckedChange?.(false) }),
        '日曜日',
      ]),
    ]),
  ]);
}

function setMessage(root: HTMLElement, selector: string, id: string | undefined, text: string) {
  const message = root.querySelector<HTMLElement>(selector)!;
  message.id = id ?? '';
  message.textContent = text;
  message.hidden = !id;
}

function updateRadio(field: HTMLElement, { id, name, value, required, disabled, checked, tone, describedBy, invalid }: {
  id: string; name: string; value: string; required: boolean; disabled: boolean; checked: boolean;
  tone: RadioPreviewOptions['tone']; describedBy?: string; invalid: boolean;
}) {
  const input = field.querySelector('input')!;
  field.querySelector('label')!.htmlFor = input.id = id;
  input.name = name;
  input.value = value;
  input.disabled = disabled;
  input.required = required;
  input.checked = checked;
  if (describedBy) input.setAttribute('aria-describedby', describedBy);
  else input.removeAttribute('aria-describedby');
  if (invalid) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
  field.querySelector<HTMLElement>('.tkw-radio__circle')!.dataset.tone = tone;
}

export function AstroRadioPreview({ html, args, name }: { html: string; args: RadioStories; name: string }) {
  const host = useRef<HTMLDivElement>(null);
  const standalone = args.component === 'TRadio';
  // 同じnameの入力はどちらもAstroの見本と同じネイティブDOMで操作する。
  const markup = useMemo(() => ({
    __html: standalone
      ? html + '<label class="tkw-radio-field__label"><input type="radio" value="sunday">日曜日</label>'
      : html,
  }), [html, standalone]);
  useLayoutEffect(() => {
    const root = host.current!;
    if (args.component === 'TRadio') {
      const props = standaloneProps(args, name);
      const state = radioState(name, props, args.checked);
      updateRadio(root, { ...props, id: name, checked: args.checked, describedBy: state.describedBy, invalid: !!args.error });
      root.querySelector('.tkw-radio-field__name')!.textContent = props.label;
      setMessage(root, '.tkw-radio-field__description', state.descriptionId, props.description);
      setMessage(root, '.tkw-radio-field__error', state.errorId, props.error ? `エラー：${props.error}` : '');
      const peer = root.querySelector<HTMLInputElement>('input[value="sunday"]')!;
      peer.name = name;
      peer.required = args.required;
      peer.checked = !args.checked;
    } else {
      const props = groupProps(args, name);
      const state = radioGroupState(name, props);
      const group = root.querySelector('fieldset')!;
      const legend = group.querySelector('legend')!;
      const required = legend.querySelector<HTMLElement>('.tkw-radio-group__required')!;
      const selection = radioSelection(props.options, args.value === 'unset' ? null : args.value);
      group.id = name;
      group.disabled = props.disabled;
      group.dataset.orientation = props.orientation;
      if (state.describedBy) group.setAttribute('aria-describedby', state.describedBy);
      else group.removeAttribute('aria-describedby');
      if (props.error) group.setAttribute('aria-invalid', 'true');
      else group.removeAttribute('aria-invalid');
      legend.replaceChildren(props.label, required);
      required.hidden = !props.required;
      setMessage(group, '.tkw-radio-group__description', state.descriptionId, props.description);
      setMessage(group, '.tkw-radio-group__error', state.errorId, props.error ? `エラー：${props.error}` : '');
      group.querySelectorAll<HTMLElement>('.tkw-radio-field').forEach((field, index) => {
        const option = props.options[index]!;
        updateRadio(field, { id: `${name}-${index}`, name, value: option.value, disabled: !!option.disabled,
          required: props.required && !option.disabled, checked: selection === option.value, tone: props.tone,
          describedBy: state.errorId, invalid: !!props.error });
      });
    }
    const change = (event: Event) => {
      const input = event.target as HTMLInputElement;
      if (!input.checked) return;
      if (args.component === 'TRadio') args.onCheckedChange?.(input.value === 'monday');
      else reportValue(args, input.value);
    };
    root.addEventListener('change', change);
    return () => root.removeEventListener('change', change);
  }, [html, args, name]);

  if (args.component === 'TRadioGroup') return <div ref={host} dangerouslySetInnerHTML={markup} />;
  return <fieldset className="tkw-radio-group">
    <legend className="tkw-radio-group__label">週の開始曜日</legend>
    <div className="tkw-radio-group__options" ref={host} dangerouslySetInnerHTML={markup} />
  </fieldset>;
}
