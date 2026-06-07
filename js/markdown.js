// Tiny, safe Markdown renderer for explanation text.
// Escapes all HTML first, then applies a small, predictable subset:
// fenced code blocks, headings, lists, blockquotes, inline code, bold, italic, links.

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

// Private-use sentinel char that cannot appear in real explanation text.
const SENT = '';
const SENT_RE = new RegExp(SENT + '(\\d+)' + SENT, 'g');

// Inline formatting on a single line of raw (un-escaped) text.
function inline(raw) {
  let text = escapeHtml(raw);

  // protect inline code spans so bold/italic don't touch their contents
  const codes = [];
  text = text.replace(/`([^`]+)`/g, (_m, c) => {
    codes.push(c);
    return SENT + (codes.length - 1) + SENT;
  });

  // links [text](http...)
  text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    (_m, label, url) => `<a href="${url}" target="_blank" rel="noopener">${label}</a>`);

  // bold then italic
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  text = text.replace(/(^|[^*\w])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  text = text.replace(/(^|[^_\w])_([^_\n]+)_/g, '$1<em>$2</em>');

  // restore code spans
  text = text.replace(SENT_RE, (_m, n) => `<code class="inline">${codes[n]}</code>`);
  return text;
}

const STARTERS = [/^```/, /^#{1,6}\s/, /^>\s?/, /^\s*[-*+]\s+/, /^\s*\d+[.)]\s+/];
const isStarter = (line) => STARTERS.some((re) => re.test(line));

export function renderMarkdown(src) {
  if (!src) return '';
  const lines = String(src).replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // fenced code block
    const fence = line.match(/^```\s*([\w+-]*)\s*$/);
    if (fence) {
      const lang = fence[1] || '';
      const buf = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) { buf.push(lines[i]); i++; }
      i++; // closing fence
      const cls = lang ? ` class="language-${lang}"` : '';
      out.push(`<pre><code${cls}>${escapeHtml(buf.join('\n'))}</code></pre>`);
      continue;
    }

    // blank line
    if (/^\s*$/.test(line)) { i++; continue; }

    // heading
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) { const lvl = h[1].length + 2; out.push(`<h${lvl}>${inline(h[2])}</h${lvl}>`); i++; continue; }

    // blockquote
    if (/^>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^>\s?/, '')); i++; }
      out.push(`<blockquote>${inline(buf.join(' '))}</blockquote>`);
      continue;
    }

    // unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*+]\s+/, '')); i++; }
      out.push(`<ul>${items.map((it) => `<li>${inline(it)}</li>`).join('')}</ul>`);
      continue;
    }

    // ordered list
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+[.)]\s+/, '')); i++; }
      out.push(`<ol>${items.map((it) => `<li>${inline(it)}</li>`).join('')}</ol>`);
      continue;
    }

    // paragraph: gather until blank line or a block starter
    const buf = [line]; i++;
    while (i < lines.length && !/^\s*$/.test(lines[i]) && !isStarter(lines[i])) { buf.push(lines[i]); i++; }
    out.push(`<p>${inline(buf.join(' '))}</p>`);
  }

  return out.join('\n');
}

// Inline-only render (no block elements) — for question and option text.
export function renderInline(s) {
  return inline(s == null ? '' : String(s));
}

// Run highlight.js over any <pre><code> inside a container, if it loaded.
export function highlightWithin(container) {
  if (!container || typeof window === 'undefined' || !window.hljs) return;
  container.querySelectorAll('pre code').forEach((el) => {
    try { window.hljs.highlightElement(el); } catch (e) { /* ignore */ }
  });
}
