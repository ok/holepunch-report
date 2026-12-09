// Client-side search over /search.json. Nothing typed here leaves the browser.
const input = document.querySelector('#q')
const out = document.querySelector('#results')
const count = document.querySelector('#count')
const index = await (await fetch('/search.json')).json()

function show () {
  const words = input.value.toLowerCase().split(/\s+/).filter(Boolean)
  const hits = words.length ? index.filter((c) => words.every((w) => `${c.r} ${c.t} ${c.w} ${c.a} ${c.v || ''}`.toLowerCase().includes(w))) : []
  count.textContent = words.length ? `${hits.length} of ${index.length} changes` : `${index.length} changes indexed`
  out.replaceChildren(...hits.slice(0, 100).map((c) => {
    const a = document.createElement('a'); a.className = 'row'; a.href = c.p
    for (const [cls, text] of [['name', c.r], ['text', c.t.replaceAll('`', '')], ['muted small', c.d], [`chip ${c.k}`, c.c]]) {
      const s = document.createElement('span'); s.className = cls; s.textContent = text; a.append(s)
    }
    return a
  }))
}
input.addEventListener('input', show)
input.value = new URLSearchParams(location.search).get('q') || ''
show()
