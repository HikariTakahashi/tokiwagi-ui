export const switchTones = ['green', 'teal', 'blue', 'violet', 'rose', 'coral', 'amber'] as const;
export type SwitchTone = typeof switchTones[number];

export type SwitchOptions = {
  label?: string;
  description?: string;
  error?: string;
  tone?: SwitchTone;
  defaultChecked?: boolean;
  value?: string;
};

export function switchState(
  id: string,
  { label, description, error, tone = 'blue', defaultChecked, value }: SwitchOptions,
  checked?: boolean,
  describedBy?: string | null,
) {
  if (!switchTones.includes(tone)) throw new Error('TSwitchのtoneには7色のプライマリーを指定してください');
  for (const [name, flag] of Object.entries({ checked, defaultChecked })) {
    if (flag !== undefined && typeof flag !== 'boolean') throw new Error(`TSwitchの${name}にはbooleanを指定してください`);
  }
  for (const [name, content] of Object.entries({ label, description, error, value })) {
    if (content !== undefined && typeof content !== 'string') throw new Error(`TSwitchの${name}には文字列を指定してください`);
  }
  const descriptionId = description ? `${id}-description` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const references = [describedBy, descriptionId, errorId].join(' ').split(/\s+/).filter(Boolean);
  return { tone, descriptionId, errorId, describedBy: [...new Set(references)].join(' ') || undefined };
}
