// Atom and JSON Feed writers. Items: { id, url, title, date, summary (plain text), html }.
export const xml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]))

export function atom ({ title, subtitle, home, self, items }) {
  const updated = items[0]?.date || new Date(0).toISOString()
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="en">
  <title>${xml(title)}</title>
  <subtitle>${xml(subtitle)}</subtitle>
  <link href="${xml(self)}" rel="self" type="application/atom+xml"/>
  <link href="${xml(home)}" rel="alternate" type="text/html"/>
  <id>${xml(self)}</id>
  <updated>${xml(updated)}</updated>
  <author><name>Holepunch Report</name></author>
${items.map((i) => `  <entry>
    <title>${xml(i.title)}</title>
    <link href="${xml(i.url)}"/>
    <id>${xml(i.id)}</id>
    <updated>${xml(i.date)}</updated>
    <summary>${xml(i.summary)}</summary>
    <content type="html">${xml(i.html)}</content>
  </entry>`).join('\n')}
</feed>
`
}

export function jsonFeed ({ title, subtitle, home, self, items }) {
  return JSON.stringify({
    version: 'https://jsonfeed.org/version/1.1',
    title,
    description: subtitle,
    home_page_url: home,
    feed_url: self,
    language: 'en',
    items: items.map((i) => ({ id: i.id, url: i.url, title: i.title, summary: i.summary, content_html: i.html, date_published: i.date, tags: i.tags }))
  }, null, 2) + '\n'
}
