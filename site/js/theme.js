// Theme toggle. Loaded in <head> without defer so a saved choice applies before first paint.
// With no saved choice the site follows the system setting.
const root = document.documentElement
const KEY = 'theme'
const saved = (() => { try { return localStorage.getItem(KEY) } catch { return null } })()
if (saved === 'light' || saved === 'dark') root.dataset.theme = saved

const current = () => root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

function label (btn) {
  const next = current() === 'dark' ? 'light' : 'dark'
  btn.setAttribute('aria-label', `Switch to ${next} theme`)
  btn.title = `Switch to ${next} theme`
}

document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('theme-toggle')
  if (!btn) return
  btn.hidden = false
  label(btn)
  btn.addEventListener('click', () => {
    const next = current() === 'dark' ? 'light' : 'dark'
    root.dataset.theme = next
    try { localStorage.setItem(KEY, next) } catch {}
    label(btn)
  })
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => label(btn))
})
