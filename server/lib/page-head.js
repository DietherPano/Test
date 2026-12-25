const DEFAULTS = {
  title: 'Hall of Achievements',
  description: 'Walk through a pixel-art museum of projects that people are proud of.',
  image: null,
};
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (text) => text.replace(/[&<>"']/g, (character) => ENTITIES[character]);

/** Puts a page's title and link preview into the HTML. Everything in `page` came from people. */
export function fillPageHead(html, page) {
  const { title, description, image } = { ...DEFAULTS, ...page };
  const tag = (property, content) =>
    `<meta property="og:${property}" content="${escapeHtml(content)}" />`;
  const head = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    tag('title', title),
    tag('description', description),
    tag('type', 'website'),
    `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}" />`,
    ...(image ? [tag('image', image)] : []),
  ].join('\n    ');
  // A function, because "$&" in a title would otherwise be special.
  return html.replace(/<title>.*?<\/title>/s, () => head);
}
