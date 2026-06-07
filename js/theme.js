// Theme state: dark (default) / light, persisted in localStorage.
// The initial attribute is set by an inline script in index.html to avoid a flash.

const THEMES = ['dark', 'light'];
const subs = new Set();

function detect() {
  try {
    const saved = localStorage.getItem('ia-theme');
    if (THEMES.includes(saved)) return saved;
  } catch (e) { /* ignore */ }
  try {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) return 'light';
  } catch (e) { /* ignore */ }
  return 'dark';
}

let current = detect();

export function getTheme() { return current; }

export function setTheme(theme) {
  if (!THEMES.includes(theme)) return;
  current = theme;
  try { localStorage.setItem('ia-theme', theme); } catch (e) { /* ignore */ }
  document.documentElement.setAttribute('data-theme', theme);
  subs.forEach((fn) => fn(theme));
}

export function toggleTheme() { setTheme(current === 'dark' ? 'light' : 'dark'); }

export function onThemeChange(fn) { subs.add(fn); return () => subs.delete(fn); }
