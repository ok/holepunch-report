// Turns the JSON under data/ into the structures the templates render.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { atom, jsonFeed, xml } from './feed.js'

const DATA = 'data'
const read = (f) => JSON.parse(readFileSync(f, 'utf8'))
const list = (d) => (existsSync(d) ? readdirSync(d) : [])
const RANK = { high: 0, medium: 1, low: 2, none: 3 }
const CATEGORY = {
  breaking: ['Breaking', 'c-break'], 'behaviour-change': ['Behaviour change', 'c-behav'], security: ['Security', 'c-sec'],
  feature: ['New feature', 'c-feat'], fix: ['Fix', 'c-fix'], performance: ['Performance', 'c-fix'], docs: ['Docs', 'c-fix'], internal: ['Internal', 'c-fix']
}
const WHY = { 'commit-message': 'from the commit message', 'code-comments': 'from code comments', tests: 'from the tests', 'inferred-from-diff': 'inferred from the diff' }
const AREAS = [
  ['Hypercore stack and peer-to-peer', /^(hyper|core|auto|blind|dht|protomux|compact-encoding|secret-stream|udx|b4a|corestore|keet|sodium|noise|cable|expo-cable)/],
  ['Pear', /^pear/],
  ['Bare runtime and modules', /^(bare|bark|libjs)/],
  ['Native libraries and build tooling', /^(lib|cmake|gear|lunte)/]
]
const area = (name) => (AREAS.find(([, re]) => re.test(name)) || ['Other tools and modules'])[0]

const day = (iso) => new Date(iso).toISOString().slice(0, 10)
const utc = (d) => new Date(d + 'T00:00:00Z')
const fmt = (d, o) => utc(d).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o })
const dayLabel = (d) => fmt(d, { day: 'numeric', month: 'long', year: 'numeric' })
const shortDay = (d) => fmt(d, { weekday: 'short', day: 'numeric', month: 'short' })
const addDays = (d, n) => new Date(utc(d).getTime() + n * 864e5).toISOString().slice(0, 10)
function week (d) {
  const start = addDays(d, -((utc(d).getUTCDay() + 6) % 7)) // Monday
  const thu = utc(addDays(start, 3))
  const n = Math.floor((thu - Date.UTC(thu.getUTCFullYear(), 0, 1)) / 864e5 / 7) + 1
  const end = addDays(start, 6)
  const sameMonth = start.slice(0, 7) === end.slice(0, 7)
  return {
    id: `${thu.getUTCFullYear()}-W${String(n).padStart(2, '0')}`,
    start,
    end,
    label: `${fmt(start, sameMonth ? { day: 'numeric' } : { day: 'numeric', month: 'long' })} – ${dayLabel(end)}`
  }
}
const stats = (changes) => ({
  changes: changes.length,
  repos: new Set(changes.map((c) => c.repo)).size,
  high: changes.filter((c) => c.summary.impact === 'high').length,
  internal: changes.filter((c) => c.summary.impact === 'none').length
})
const byImpact = (a, b) => RANK[a.summary.impact] - RANK[b.summary.impact] || b.date.localeCompare(a.date)
const plain = (s) => String(s || '').replace(/`/g, '')
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s)

function groupByRepo (changes, releases) {
  const map = new Map()
  for (const c of changes) map.set(c.repo, [...(map.get(c.repo) || []), c])
  const repos = [...map].map(([name, list]) => {
    const sorted = [...list].sort(byImpact)
    return { name, area: area(name), changes: sorted, top: sorted[0], count: list.length, release: (releases[name] || []).filter((r) => list.some((c) => c.release === r.version)).at(-1)?.version }
  }).sort((a, b) => byImpact(a.top, b.top) || a.name.localeCompare(b.name))
  const groups = new Map()
  for (const r of repos) groups.set(r.area, [...(groups.get(r.area) || []), r])
  return [...AREAS.map(([n]) => n), 'Other tools and modules'].filter((n) => groups.has(n)).map((name) => ({ name, repos: groups.get(name) }))
}

export function build () {
  const url = (process.env.URL || 'http://localhost:8080').replace(/\/$/, '')
  const meta = existsSync(`${DATA}/repos.json`) ? read(`${DATA}/repos.json`) : {}
  const releases = Object.fromEntries(list(`${DATA}/releases`).map((f) => [f.replace(/\.json$/, ''), read(join(DATA, 'releases', f))]))

  const changes = list(`${DATA}/changes`).flatMap((r) => list(join(DATA, 'changes', r)).map((f) => read(join(DATA, 'changes', r, f))))
    .filter((c) => /^[\w.-]+$/.test(c.repo) && /^[0-9a-f]{40}$/.test(c.sha))
    .map((c) => {
      const [categoryLabel, chip] = CATEGORY[c.summary.category] || CATEGORY.internal
      const d = day(c.date)
      return { ...c, day: d, dayLabel: shortDay(d), week: week(d).id, short: c.sha.slice(0, 7), path: `/repo/${c.repo}/#c-${c.sha.slice(0, 7)}`, categoryLabel, chip, whyLabel: WHY[c.summary.why_source] || 'inferred from the diff' }
    })
    .sort((a, b) => b.date.localeCompare(a.date))
  const find = (repo, sha) => changes.find((c) => c.repo === repo && c.sha === sha)

  const days = [...new Set(changes.map((c) => c.day))].sort().reverse().map((d) => {
    const mine = changes.filter((c) => c.day === d)
    const file = `${DATA}/digests/daily/${d}.json`
    const digest = existsSync(file) ? read(file) : null
    const highlights = (digest?.highlights || []).map((h) => ({ change: find(h.repo, h.sha), reason: h.reason })).filter((h) => h.change)
    return { date: d, label: dayLabel(d), short: shortDay(d), week: week(d).id, headline: digest?.headline, overview: digest?.overview, highlights, changes: mine, groups: groupByRepo(mine, releases), stats: stats(mine) }
  })

  const weeks = [...new Set(days.map((d) => d.week))].map((id) => {
    const wdays = days.filter((d) => d.week === id)
    const w = week(wdays[0].date)
    const mine = changes.filter((c) => c.week === id)
    const urgent = (c) => ['breaking', 'security', 'behaviour-change'].indexOf(c.summary.category) + 1 || 4
    const highlights = wdays.flatMap((d) => d.highlights).sort((a, b) => urgent(a.change) - urgent(b.change) || byImpact(a.change, b.change)).slice(0, 10)
    const released = Object.values(releases).flat().filter((r) => day(r.date) >= w.start && day(r.date) <= w.end).length
    return { ...w, days: wdays, changes: mine, highlights, groups: groupByRepo(mine, releases), stats: { ...stats(mine), releases: released } }
  })

  const repos = [...new Set(changes.map((c) => c.repo))].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })).map((name) => {
    const mine = changes.filter((c) => c.repo === name)
    const byWeek = [...new Set(mine.map((c) => c.week))].map((id) => ({ id, label: week(mine.find((c) => c.week === id).day).label, changes: mine.filter((c) => c.week === id) }))
    return { name, area: area(name), description: meta[name]?.description, language: meta[name]?.language, changes: mine, weeks: byWeek, latest: mine[0], releases: [...(releases[name] || [])].reverse().slice(0, 12).map((r) => ({ ...r, label: shortDay(day(r.date)) })) }
  })

  const runs = list(`${DATA}/usage`).map((f) => read(join(DATA, 'usage', f))).sort((a, b) => b.started.localeCompare(a.started))
    .map((r) => ({ ...r, label: dayLabel(day(r.started)), window: `${day(r.since)} to ${day(r.until)}`, summarised: r.calls.filter((c) => c.kind === 'changes').length }))
  const sum = (k) => runs.reduce((n, r) => n + (r.totals?.[k] || 0), 0)
  const usage = { runs, totals: { calls: sum('calls'), input: sum('input_tokens') + sum('cache_write_tokens'), cache_read: sum('cache_read_tokens'), output: sum('output_tokens'), usd: sum('list_price_usd'), changes: changes.length } }

  // ---- feeds and search index, written out by site/files.11ty.js
  const changeItem = (c) => ({
    id: `${url}${c.path}`,
    url: `${url}${c.path}`,
    title: clip(`${c.repo}: ${plain(c.summary.title)}`, 200),
    date: new Date(c.date).toISOString(),
    summary: clip(plain(c.summary.for_app_developers), 280),
    tags: [c.repo, c.summary.category, `impact-${c.summary.impact}`],
    html: `<p><strong>${xml(c.categoryLabel)}</strong>${c.release ? ` in ${xml(c.repo)} ${xml(c.release)}` : ''}</p><p>${xml(plain(c.summary.what))}</p><p><strong>Why:</strong> ${xml(plain(c.summary.why))}</p><p><strong>For your app:</strong> ${xml(plain(c.summary.for_app_developers))}</p><p><a href="${xml(c.url)}">Source on GitHub</a></p>`
  })
  const digestItem = (kind, path, label, date, headline, overview, highlights) => ({
    id: `${url}${path}`,
    url: `${url}${path}`,
    title: clip(`Holepunch ${kind}, ${label}: ${plain(headline)}`, 240),
    date,
    summary: clip(plain(headline), 280),
    html: `${overview ? `<p>${xml(plain(overview))}</p>` : ''}<ul>${highlights.map((h) => `<li><a href="${xml(url + h.change.path)}">${xml(h.change.repo)}</a>: ${xml(plain(h.reason))}</li>`).join('')}</ul>`
  })
  const important = changes.filter((c) => c.summary.impact === 'high' || ['breaking', 'behaviour-change', 'security'].includes(c.summary.category))
  const defs = [
    { slug: 'daily', title: 'Holepunch Report: daily digest', subtitle: 'One entry per day summarising changes across the Holepunch GitHub organization.', home: '/', items: days.filter((d) => d.headline).slice(0, 30).map((d) => digestItem('daily', `/day/${d.date}/`, d.short, `${d.date}T23:59:59Z`, d.headline, d.overview, d.highlights)) },
    { slug: 'weekly', title: 'Holepunch Report: weekly digest', subtitle: 'One entry per week with the changes that matter to application developers.', home: '/', items: weeks.filter((w) => w.highlights.length).slice(0, 26).map((w) => digestItem('weekly', `/week/${w.id}/`, w.label, `${w.days[0].date}T23:59:59Z`, w.highlights.slice(0, 3).map((h) => `${h.change.repo}: ${h.change.summary.title}`).join('; '), null, w.highlights)) },
    { slug: 'highlights', title: 'Holepunch Report: high-impact changes', subtitle: 'Breaking changes, behaviour changes, security fixes and other high-impact changes, one entry each.', home: '/', items: important.slice(0, 60).map(changeItem) },
    { slug: 'all', title: 'Holepunch Report: all changes', subtitle: 'Every summarised change across the Holepunch GitHub organization.', home: '/', items: changes.slice(0, 200).map(changeItem) },
    ...repos.map((r) => ({ slug: `repo/${r.name}`, title: `Holepunch Report: ${r.name}`, subtitle: `Summarised changes to holepunchto/${r.name}.`, home: `/repo/${r.name}/`, items: r.changes.slice(0, 50).map(changeItem) }))
  ]
  const files = defs.flatMap((f) => {
    const base = { title: f.title, subtitle: f.subtitle, home: url + f.home, items: f.items }
    return [
      { path: `/feed/${f.slug}.xml`, body: atom({ ...base, self: `${url}/feed/${f.slug}.xml` }) },
      { path: `/feed/${f.slug}.json`, body: jsonFeed({ ...base, self: `${url}/feed/${f.slug}.json` }) }
    ]
  })
  files.push({ path: '/search.json', body: JSON.stringify(changes.map((c) => ({ r: c.repo, t: c.summary.title, w: c.summary.what, a: c.summary.for_app_developers, c: c.categoryLabel, k: c.chip, d: c.dayLabel, p: c.path, v: c.release }))) })

  return { url, generated: dayLabel(day(new Date().toISOString())), changes, days, weeks, repos, usage, files }
}
