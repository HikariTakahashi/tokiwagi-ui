import { LiveCodeError } from '../lib/component-doc-code';
import type { DocFramework } from '../lib/component-doc-examples';
import type { LiveDocNode } from '../lib/component-doc-live-code';

type Unmount = () => void;
type Mount = (container: HTMLElement, node: LiveDocNode) => Unmount;
type Sample = { label?: string; state?: string };
type SampleGroup = { title?: string; samples: Sample[] };

function previewLayout(original: HTMLElement): SampleGroup[] {
  return [...original.querySelectorAll<HTMLElement>(':scope > .component-doc-preview-group')].map(group => ({
    title: group.querySelector('h3')?.textContent ?? undefined,
    samples: [...group.querySelectorAll<HTMLElement>('.component-doc-sample')].map(sample => ({
      label: sample.querySelector('.component-doc-sample-label')?.textContent ?? undefined,
      state: sample.querySelector<HTMLElement>('[data-demo-state]')?.dataset.demoState,
    })),
  }));
}

async function mountFor(framework: DocFramework, nodes: LiveDocNode[], panel: HTMLElement): Promise<Mount> {
  const buttonTemplate = panel.ownerDocument.querySelector<HTMLTemplateElement>('template[data-doc-astro-button]');
  if (framework === 'astro' && buttonTemplate && nodes.every(node => node.tag === 'TButton'
    && node.children.every(child => typeof child === 'string'))) {
    const { mountAstroDocButton } = await import('./component-doc-live-astro-button');
    return (container, node) => mountAstroDocButton(container, node, buttonTemplate);
  }
  if (framework === 'vue') return (await import('./component-doc-live-vue')).mountVueDocPreview;
  return (await import('./component-doc-live-react')).mountReactDocPreview;
}

function sectionGroups(layout: SampleGroup[], nodes: LiveDocNode[], labelProp?: string) {
  if (layout.length === 2 && labelProp === 'tone') {
    const [neutral, primary] = layout;
    const isNeutral = (node: LiveDocNode) => String(node.props.tone ?? 'neutral').startsWith('neutral');
    return [{ title: neutral!.title, nodes: nodes.filter(isNeutral), samples: neutral!.samples },
      { title: primary!.title, nodes: nodes.filter(node => !isNeutral(node)), samples: primary!.samples }];
  }

  const { title, samples } = layout[0]!;
  const variants = samples.every(sample => sample.state) && nodes.length === 1 ? samples.map(() => nodes[0]!) : nodes;
  return [{ title, samples, nodes: variants }];
}

export async function prepareDocPreview(panel: HTMLElement, original: HTMLElement, nodes: LiveDocNode[], framework: DocFramework) {
  const mount = await mountFor(framework, nodes, panel);
  const doc = panel.ownerDocument;
  const fragment = doc.createDocumentFragment();
  const unmounts: Unmount[] = [];
  const labelProp = panel.dataset.docLabelProp;
  const groups = sectionGroups(previewLayout(original), nodes, labelProp);
  const dispose = () => { for (const unmount of unmounts) unmount(); };

  try {
    for (const { title, nodes, samples } of groups) {
      if (!nodes.length) continue;
      const group = doc.createElement('div');
      group.className = 'component-doc-preview-group';
      if (title) {
        const heading = doc.createElement('h3');
        heading.textContent = title;
        group.append(heading);
      }
      const list = doc.createElement('ul');
      list.className = 'component-doc-samples';
      for (const [index, node] of nodes.entries()) {
        const item = doc.createElement('li');
        item.className = 'component-doc-sample';
        item.dataset.previewTag = node.tag;
        const body = doc.createElement('div');
        body.className = 'component-doc-sample-content';
        const sample = samples[index];
        if (sample?.state) body.dataset.demoState = sample.state;
        try {
          unmounts.push(mount(body, node));
        } catch (error) {
          throw new LiveCodeError(error instanceof Error ? error.message : 'プレビューの設定を確認してください。', node.offset);
        }

        item.append(body);
        const labelText = labelProp ? String(node.props[labelProp] ?? '既定') : sample ? sample.label : node.tag;
        if (labelText) {
          const label = doc.createElement('span');
          label.className = 'component-doc-sample-label';
          label.textContent = labelText;
          item.append(label);
        }
        list.append(item);
      }
      group.append(list);
      fragment.append(group);
    }
  } catch (error) {
    dispose();
    throw error;
  }
  return { fragment, dispose };
}
