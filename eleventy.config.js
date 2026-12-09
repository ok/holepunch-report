const escape = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ 'site/css': 'css', 'site/js': 'js', 'site/icons': 'icons', 'site/favicon.ico': 'favicon.ico' })
  // Summaries are model output built from untrusted diffs: escape first, then allow `code` spans only.
  eleventyConfig.addFilter('inline', (s) => escape(s).replace(/`([^`]+)`/g, '<code>$1</code>'))
  eleventyConfig.addFilter('num', (n) => Number(n || 0).toLocaleString('en-GB'))
  eleventyConfig.addFilter('usd', (n) => '$' + Number(n || 0).toFixed(2))
  return { dir: { input: 'site', output: '_site' }, htmlTemplateEngine: 'njk', markdownTemplateEngine: 'njk' }
}
