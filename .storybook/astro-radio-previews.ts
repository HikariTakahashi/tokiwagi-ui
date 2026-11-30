import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { astroPreviewDataPlugin } from './astro-preview-data.ts';
import type { RadioPreviews } from '../src/stories/radio-preview.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const execute = promisify(execFile);

export function astroRadioPreviewsPlugin(): Plugin {
  const dependencies = [
    'scripts/render-astro-radio-previews.ts', 'src/astro/TRadio.astro', 'src/astro/TRadioProps.ts',
    'src/astro/TRadioGroup.astro', 'src/astro/TRadioGroupProps.ts',
    'src/astro/index.ts', 'src/lib/radio.ts', 'src/stories/radio-preview.ts',
  ].map(path => join(root, path));
  return astroPreviewDataPlugin('radios', async (): Promise<RadioPreviews> => {
    const directory = await mkdtemp(join(tmpdir(), 'tkw-astro-radios-'));
    try {
      const output = join(directory, 'previews.json');
      await execute('bun', ['scripts/render-astro-radio-previews.ts', output], { cwd: root });
      return JSON.parse(await readFile(output, 'utf8'));
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }, dependencies);
}
