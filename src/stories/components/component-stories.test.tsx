import { expect, mock, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { iconNames } from '../../lib/icon-sources';
import { encodeBrandText, decodeBrandText, savedBrandText } from '../brand-text-args';

mock.module('virtual:tkw-astro-icons', () => ({ default: '/astro-icons.json' }));
mock.module('virtual:tkw-astro-logos', () => ({ default: '/astro-logos.json' }));
mock.module('virtual:tkw-astro-brands', () => ({ default: '/astro-brands.json' }));
mock.module('virtual:tkw-astro-headers', () => ({ default: '/astro-headers.json' }));
mock.module('virtual:tkw-astro-texts', () => ({ default: '/astro-texts.json' }));
mock.module('virtual:tkw-astro-buttons', () => ({ default: '/astro-buttons.json' }));
mock.module('virtual:tkw-astro-cards', () => ({ default: '/astro-cards.json' }));
mock.module('virtual:tkw-astro-sidebars', () => ({ default: '/astro-sidebars.json' }));
mock.module('virtual:tkw-astro-switches', () => ({ default: '/astro-switches.json' }));
mock.module('virtual:tkw-astro-sliders', () => ({ default: '/astro-sliders.json' }));
mock.module('virtual:tkw-astro-checkboxes', () => ({ default: '/astro-checkboxes.json' }));
mock.module('virtual:tkw-astro-radios', () => ({ default: '/astro-radios.json' }));
mock.module('virtual:tkw-astro-selects', () => ({ default: '/astro-selects.json' }));
mock.module('virtual:tkw-astro-links', () => ({ default: '/astro-links.json' }));
mock.module('virtual:tkw-astro-link-buttons', () => ({ default: '/astro-link-buttons.json' }));
const icon = await import('../TIcon.stories');
const logo = await import('../TLogo.stories');
const brand = await import('../TBrand.stories');
const text = await import('../TText.stories');
const button = await import('../TButton.stories');
const switchStory = await import('../TSwitch.stories');
const slider = await import('../TSlider.stories');
const checkbox = await import('../TCheckbox.stories');
const radio = await import('../TRadio.stories');
const radioGroup = await import('../TRadioGroup.stories');
const select = await import('../TSelect.stories');
const card = await import('../TCard.stories');
const link = await import('../TLink.stories');
const linkButton = await import('../TLinkButton.stories');
const header = await import('../THeader.stories');
const headerSection = await import('../THeaderSection.stories');
const headerButton = await import('../THeaderButton.stories');
const headerGroup = await import('../THeaderButtonGroup.stories');
const bellOff = await import('../icon-examples/bell-off.stories');
const { ComponentPreview } = await import('./ComponentPreview');

// 日本語・記号・絵文字をURLで安全な文字列へ変換し、不正な保存値は無視する。
test('ブランド名はStorybookのURLで復元できる文字コードとして保存する', () => {
  for (const text of ['TokiWa Calendar', 'ときわカレンダー', '<img> & :; /', '予定📅', '1', 'あ']) {
    const code = encodeBrandText(text);
    expect(code).toMatch(/^[a-zA-Z0-9 _-]*$/);
    expect(decodeBrandText(code)).toBe(text);
    const query = new URLSearchParams({ args: `framework:astro;size:64;textcode:${code}` });
    expect(savedBrandText(`?${query}`)).toBe(text);
  }
  expect(encodeBrandText('Tokiwagi UI')).toBe('');
  for (const code of [undefined, 123, '', 'invalid', 'u-110000', 'u-61--62', '<script>']) {
    expect(decodeBrandText(code)).toBeUndefined();
  }
  expect(savedBrandText('?path=/story/components-tbrand--default')).toBeUndefined();
});

// 各ストーリーがbell-offと同じ中央表示・標準パネルを使い、必要な設定だけを公開することを確認する。
test('コンポーネントストーリーはbell-offと同じ最小構成を持つ', () => {
  for (const [name, story, controls] of [
    ['TCard', card, ['framework', 'view', 'variant', 'size', 'as', 'title', 'description', 'text', 'href']],
    ['TSwitch', switchStory, ['framework', 'checked', 'label', 'description', 'error', 'tone', 'disabled', 'required']],
    ['TSlider', slider, ['framework', 'value', 'min', 'max', 'step', 'validationMin', 'validationMax', 'unit', 'label', 'description', 'error', 'tone', 'disabled']],
    ['TCheckbox', checkbox, ['framework', 'checked', 'indeterminate', 'label', 'description', 'error', 'tone', 'disabled', 'required']],
    ['TRadio', radio, ['framework', 'checked', 'label', 'description', 'error', 'tone', 'disabled', 'required']],
    ['TRadioGroup', radioGroup, ['framework', 'value', 'label', 'description', 'error', 'orientation', 'tone', 'disabled', 'required', 'disableSaturday']],
    ['TSelect', select, ['framework', 'value', 'placeholder', 'label', 'description', 'error', 'tone', 'size', 'disabled', 'required', 'disableCard']],
    ['TLinkButton', linkButton, ['framework', 'text', 'href', 'tone', 'size', 'weight', 'leadingIcon', 'trailingIcon', 'disabled', 'target', 'rel', 'aria-current']],
    ['TLink', link, ['framework', 'text', 'href', 'tone', 'size', 'leadingIcon', 'trailingIcon', 'target', 'rel', 'aria-current']],
    ['TButton', button, ['framework', 'text', 'tone', 'size', 'weight', 'leadingIcon', 'trailingIcon', 'disabled']],
    ['TText', text, ['framework', 'text', 'as', 'size', 'responsive', 'sizeSm', 'sizeLg', 'weight', 'lineHeight', 'tone', 'align', 'truncate', 'lineClamp', 'whiteSpace', 'inherit', 'italic', 'decoration']],
    ['TIcon', icon, ['framework', 'name', 'size', 'color']],
    ['TLogo', logo, ['framework', 'size', 'decorative']],
    ['TBrand', brand, ['framework', 'text', 'size']],
    ['THeader', header, ['framework', 'rowCount', 'backgroundColor', 'tone', 'disabled', 'view']],
    ['THeaderSection', headerSection, ['framework', 'position']],
    ['THeaderButton', headerButton, ['framework', 'tone', 'content', 'text', 'icon', 'active', 'selected', 'disabled']],
    ['THeaderButtonGroup', headerGroup, ['framework', 'tone', 'disabled', 'view']],
  ] as const) {
    const meta = story.default;
    expect(meta.title).toBe(`コンポーネント/${name.startsWith('THeader') ? 'ヘッダー' : name}`);
    expect(meta.id).toBe(`components-${name.toLowerCase()}`);
    expect(story.Default.name).toBe(name);
    expect(meta.tags).toEqual(['!autodocs']);
    expect(meta.parameters.layout).toBe(bellOff.default.parameters.layout);
    expect(meta.parameters.options).toEqual(bellOff.default.parameters.options);
    expect(meta.parameters.controls).toEqual({ disable: false, include: [...controls], disableSaveFromUI: true });
    expect(Object.keys(meta.argTypes).filter(key => !['textcode', 'hrefcode'].includes(key))).toEqual([...controls]);
    expect(meta.argTypes.framework.options).toEqual(['react', 'vue', 'astro']);
    if (name === 'THeaderButton') expect(story.Default.play).toBeFunction();
    else expect(story.Default.play).toBeUndefined();
  }
  expect(icon.default.args).toEqual({ framework: 'react', name: 'bell', size: 24, color: 'currentColor' });
  expect(logo.default.args).toEqual({ framework: 'react', size: 32, decorative: false });
  expect(brand.default.args).toEqual({ framework: 'react', text: 'Tokiwagi UI', size: 32, textcode: '' });
  expect(headerButton.default.argTypes.icon.options).toEqual(iconNames);
  for (const variant of [headerButton.Disabled, headerButton.Vue, headerButton.VueDisabled, headerButton.Astro, headerButton.AstroDisabled]) {
    expect(variant.tags).toEqual(['!dev']);
    expect(variant.play).toBeFunction();
  }
  expect(icon.default.argTypes.name.options).toEqual(iconNames);
  expect(link.default.argTypes.size.options).toEqual(['inherit', 'sm', 'md', 'lg']);
  expect(link.default.args.size).toBe('inherit');
  expect(linkButton.default.argTypes.size.options).toEqual(['sm', 'md', 'lg']);
  expect(linkButton.default.args.size).toBe('lg');
  expect(button.default.argTypes.size.options).toEqual(['sm', 'md', 'lg']);
  expect(button.default.args.size).toBe('lg');
  expect(button.default.argTypes.trailingIcon.options).toEqual(['none', ...iconNames]);
  expect(icon.default.argTypes.size).toEqual(bellOff.default.argTypes.size);
  expect(icon.default.argTypes.color).toEqual(bellOff.default.argTypes.color);
});

// 公開入口を実描画し、説明用UIの混入や、TLogoの配色・余白・altの退行を検出する。
test('正常なReactプレビューには実コンポーネント以外のUIを追加しない', () => {
  const html = renderToStaticMarkup(createElement(ComponentPreview, { component: 'TIcon', ...icon.default.args }));
  const textHtml = renderToStaticMarkup(createElement(ComponentPreview, { component: 'TText', framework: 'react', text: '<img src=x> & 日本語', as: 'p', tone: 'error' }));
  expect(textHtml).toMatch(/^<p\b[\s\S]*<\/p>$/);
  expect(textHtml).not.toContain('<img');
  expect(textHtml).toContain('&lt;img src=x&gt; &amp; 日本語');
  expect(html).toMatch(/^<svg\b[\s\S]*<\/svg>$/);
  expect(html).toContain('width="24" height="24"');
  for (const size of [32, 64, 128] as const) {
    for (const decorative of [false, true]) {
      const logoHtml = renderToStaticMarkup(createElement(ComponentPreview, { component: 'TLogo', framework: 'react', size, decorative }));
      expect(logoHtml.match(/<img\b/g)).toHaveLength(1);
      expect(logoHtml).toContain(`alt="${decorative ? '' : 'Tokiwagi UI'}"`);
      expect(logoHtml).toContain(`padding:${size / 4}px`);
      expect(logoHtml).not.toMatch(/<(?:h1|h2|p|select|button|table|details|pre)\b/);
    }
    const brandHtml = renderToStaticMarkup(createElement(ComponentPreview, { component: 'TBrand', framework: 'react', text: 'TokiWa Calendar', size }));
    expect(brandHtml.match(/<img\b/g)).toHaveLength(1);
    expect(brandHtml).toContain('>TokiWa Calendar</span>');
    expect(brandHtml).not.toMatch(/<(?:h1|h2|p|select|button|table|details|pre)\b/);
  }
});

// DOM初期化前にVueが他のテストから読み込まれる影響を避け、独立したプロセスで実アプリの解放を確認する。
test('args更新ではVueアプリを再利用し、方式切り替えと離脱で解放する', () => {
  const script = `
    import assert from 'node:assert/strict';
    import { Window } from 'happy-dom';
    import { mock, spyOn } from 'bun:test';
    const window = new Window();
    for (const [key,value] of Object.entries({window,document:window.document,navigator:window.navigator,
      HTMLElement:window.HTMLElement,Element:window.Element,SVGElement:window.SVGElement,Node:window.Node,IS_REACT_ACT_ENVIRONMENT:true})) {
      Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});
    }
    mock.module('virtual:tkw-astro-icons',()=>({default:'/icons.json'}));
    mock.module('virtual:tkw-astro-logos',()=>({default:'/logos.json'}));
    mock.module('virtual:tkw-astro-brands',()=>({default:'/brands.json'}));
    mock.module('virtual:tkw-astro-headers',()=>({default:'/headers.json'}));
    mock.module('virtual:tkw-astro-texts',()=>({default:'/texts.json'}));
    mock.module('virtual:tkw-astro-buttons',()=>({default:'/buttons.json'}));
    mock.module('virtual:tkw-astro-cards',()=>({default:'/cards.json'}));
    mock.module('virtual:tkw-astro-sidebars',()=>({default:'/sidebars.json'}));
    mock.module('virtual:tkw-astro-switches',()=>({default:'/switches.json'}));
    mock.module('virtual:tkw-astro-sliders',()=>({default:'/sliders.json'}));
    mock.module('virtual:tkw-astro-checkboxes',()=>({default:'/checkboxes.json'}));
    mock.module('virtual:tkw-astro-radios',()=>({default:'/radios.json'}));
    mock.module('virtual:tkw-astro-selects',()=>({default:'/selects.json'}));
    mock.module('virtual:tkw-astro-links',()=>({default:'/links.json'}));
    mock.module('virtual:tkw-astro-link-buttons',()=>({default:'/link-buttons.json'}));
    let memo, cleanup;
    mock.module('storybook/preview-api',()=>({
      useArgs:()=>[{},()=>{}],
      useRef:value=>({current:value}),
      useMemo:fn=>memo??=fn(),
      useEffect:(fn,deps)=>{const dispose=fn();if(deps.length===1)cleanup=dispose;},
    }));
    const {act}=await import('react');
    const vue=await import('vue');
    const createApp=vue.createApp;
    const unmounts=[];
    spyOn(vue,'createApp').mockImplementation((...args)=>{
      const app=createApp(...args); unmounts.push(spyOn(app,'unmount')); return app;
    });
    for (const name of ['TIcon','TLogo','TBrand','TText']) {
      const {default:meta}=await import('./src/stories/'+name+'.stories.ts');
      let firstHost;
      for (const size of name==='TText'?['sm','lg']:name==='TIcon'?[20,32]:[64,128]) {
        let host;
        await act(async()=>{host=meta.render({...meta.args,framework:'vue',size,...(['TBrand','TText'].includes(name)?{text:'カレンダー'+size}:{})});document.body.append(host);});
        firstHost??=host;
        assert.equal(host,firstHost);
        const image=host.querySelector('svg,img');
        if(name==='TText') {
          assert.equal(image,null);
          assert.equal(host.querySelectorAll('.tkw-text').length,1);
        } else assert.equal(image.getAttribute('width'),String(size));
        if(['TBrand','TText'].includes(name))assert.equal(host.textContent,'カレンダー'+size);
      }
      const unmount=unmounts.at(-1);
      assert.equal(unmount.mock.calls.length,0);
      await act(async()=>meta.render({...meta.args,framework:'react'}));
      assert.equal(unmount.mock.calls.length,1);
      await act(async()=>cleanup());
      assert.equal(firstHost.children.length,0);
      firstHost.remove();
      memo=undefined;
    }
    assert.equal(unmounts.length,4);
    await window.happyDOM.close();
  `;
  const result = Bun.spawnSync([process.execPath, '-e', script], { cwd: new URL('../../..', import.meta.url).pathname });
  expect(result.stderr.toString()).toBe('');
  expect(result.exitCode).toBe(0);
});
