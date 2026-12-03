const sources = import.meta.glob<string>(['../../icons/*/*.svg', '!../../icons/logo/*.svg'], {
  query: '?url&no-inline', import: 'default', eager: true,
});

export const homeIcons = Object.entries(sources).map(([path, src]) => {
  const name = path.split('/').at(-2)!;
  return { name, src, href: '/icons/?q=' + encodeURIComponent(name) };
});

export const homeIconLimit = 12;
