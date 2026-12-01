const headerDocs = '/docs/components-theader-rules--docs';
const sidebarDocs = '/docs/components-tsidebarlayout-rules--docs';

/** Markdown原本のリポジトリ内リンクを、Storybookの閲覧先へ変換する。 */
export function componentReadmeForStorybook(readme: string, currentDocsId?: string): string {
  const destinations: Record<string, string> = {
    '../../src/stories/TSidebarLayout.stories.ts': '/story/components-tsidebarlayout--default',
    '../TSidebarLayout/README.md': `${sidebarDocs}#tsidebarlayout`,
    '../../src/stories/TSidebar.stories.ts': '/story/components-tsidebar--default',
    '../TSidebar/README.md': `${sidebarDocs}#tsidebar`,
    '../../src/stories/TSidebarMain.stories.ts': '/story/components-tsidebarmain--default',
    '../TSidebarMain/README.md': `${sidebarDocs}#tsidebarmain`,
    '../../src/stories/TSidebarHeader.stories.ts': '/story/components-tsidebarheader--default',
    '../TSidebarHeader/README.md': `${sidebarDocs}#tsidebarheader`,
    '../../src/stories/TSidebarBody.stories.ts': '/story/components-tsidebarbody--default',
    '../TSidebarBody/README.md': `${sidebarDocs}#tsidebarbody`,
    '../../src/stories/TSidebarFooter.stories.ts': '/story/components-tsidebarfooter--default',
    '../TSidebarFooter/README.md': `${sidebarDocs}#tsidebarfooter`,

    '../../src/stories/TCard.stories.ts': '/story/components-tcard--default',
    '../TCard/README.md': '/docs/components-tcard-rules--docs',
    '../../src/stories/TSwitch.stories.ts': '/story/components-tswitch--default',
    '../TSwitch/README.md': '/docs/components-tswitch-rules--docs',
    '../../src/stories/TSlider.stories.ts': '/story/components-tslider--default',
    '../TSlider/README.md': '/docs/components-tslider-rules--docs',
    '../../src/stories/TCheckbox.stories.ts': '/story/components-tcheckbox--default',
    '../TCheckbox/README.md': '/docs/components-tcheckbox-rules--docs',
    '../../src/stories/TRadio.stories.ts': '/story/components-tradio--default',
    '../TRadio/README.md': '/docs/components-tradio-rules--docs',
    '../../src/stories/TRadioGroup.stories.ts': '/story/components-tradiogroup--default',
    '../TRadioGroup/README.md': '/docs/components-tradiogroup-rules--docs',
    '../../src/stories/TSelect.stories.ts': '/story/components-tselect--default',
    '../TSelect/README.md': '/docs/components-tselect-rules--docs',
    '../../src/stories/TLinkButton.stories.ts': '/story/components-tlinkbutton--default',
    '../TLinkButton/README.md': '/docs/components-tlinkbutton-rules--docs',
    '../../src/stories/TLink.stories.ts': '/story/components-tlink--default',
    '../TLink/README.md': '/docs/components-tlink-rules--docs',
    '../TButton/README.md': '/docs/components-tbutton-rules--docs',
    '../../src/stories/TButton.stories.ts': '/story/components-tbutton--default',
    '../../src/stories/TText.stories.ts': '/story/components-ttext--default',
    '../TText/README.md': '/docs/components-ttext-rules--docs',
    '../../src/stories/typography.mdx': '/docs/typography-rules--docs',
    '../../src/stories/THeaderLink.stories.ts': '/story/components-theaderlink--default',
    '../THeaderLink/README.md': `${headerDocs}#theaderlink`,
    '../../src/stories/THeaderSection.stories.ts': '/story/components-theadersection--default',
    '../THeaderSection/README.md': `${headerDocs}#theadersection`,
    '../../src/stories/THeader.stories.ts': '/story/components-theader--default',
    '../THeader/README.md': `${headerDocs}#theader`,
    '../../src/stories/THeaderButton.stories.ts': '/story/components-theaderbutton--default',
    '../THeaderButton/README.md': `${headerDocs}#theaderbutton`,
    '../../src/stories/THeaderButtonGroup.stories.ts': '/story/components-theaderbuttongroup--default',
    '../THeaderButtonGroup/README.md': `${headerDocs}#theaderbuttongroup`,
    '../../src/stories/TBrand.stories.ts': '/story/components-tbrand--default',
    '../../src/stories/TIcon.stories.ts': '/story/components-ticon--default',
    '../../src/stories/TLogo.stories.ts': '/story/components-tlogo--default',
    '../TBrand/README.md': '/docs/components-tbrand-rules--docs',
    '../TIcon/README.md': '/docs/components-ticon-rules--docs',
    '../TLogo/README.md': '/docs/components-tlogo-rules--docs',
    '../../icons/logo/README.md': '/docs/brand-logo--docs',
    '../../src/stories/icons.mdx': '/docs/アイコン-アイコン名および用途--docs',
    '../../src/stories/icon-display.mdx': '/docs/icons-display--docs',
    '../../src/stories/icon-naming.mdx': '/docs/アイコン-命名基準--docs',
    '../../src/stories/colors.mdx': '/docs/カラー-使用ルール--docs',
  };
  const currentDocs = `/docs/${currentDocsId}--docs`;
  return readme.replace(/\]\(([^)]+)\)/g, (link, destination: string) => {
    const path = destinations[destination];
    if (!path) return link;
    return path.startsWith(`${currentDocs}#`)
      ? `](${path.slice(currentDocs.length)})`
      : `](./?path=${path})`;
  });
}
