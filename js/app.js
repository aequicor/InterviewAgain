// Собеседование, снова — main controller: routing, views, interactions.

import { t, tr, getLang, toggleLang, onLangChange, countLabel } from './i18n.js';
import { getTheme, toggleTheme, onThemeChange } from './theme.js';
import { renderMarkdown, renderInline, highlightWithin } from './markdown.js';
import {
  filterByDifficulty, difficultyCounts, answersEqual,
  createSession, scoreOf, shuffle,
} from './quiz.js';

const appEl = document.getElementById('app');
const langBtn = document.getElementById('lang-toggle');
const themeBtn = document.getElementById('theme-toggle');

// ---------- module state ----------
let TOPICS = [];
const questionCache = {};      // topicId -> questions[]
let session = null;            // active quiz session
let setupState = { difficulty: 'all', shuffle: true };

// ---------- icons ----------
const IC = {
  arrowR: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  arrowL: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
};

// ---------- small helpers ----------
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}
const topicById = (id) => TOPICS.find((x) => x.id === id);
const scrollTop = () => window.scrollTo({ top: 0, left: 0 });

function mount(html) {
  appEl.innerHTML = html;
}

async function loadQuestions(topicId) {
  if (questionCache[topicId]) return questionCache[topicId];
  const meta = topicById(topicId);
  if (!meta) throw new Error('unknown topic');
  const res = await fetch(meta.file, { cache: 'no-cache' });
  if (!res.ok) throw new Error('http ' + res.status);
  const data = await res.json();
  questionCache[topicId] = data;
  return data;
}

// ---------- header controls ----------
function renderControls() {
  const lang = getLang();
  langBtn.setAttribute('aria-label', t('aria.lang'));
  langBtn.innerHTML =
    `<span class="opt ${lang === 'ru' ? 'on' : ''}">RU</span>` +
    `<span class="opt ${lang === 'en' ? 'on' : ''}">EN</span>`;

  themeBtn.setAttribute('aria-label', t('aria.theme'));
  themeBtn.innerHTML = getTheme() === 'dark' ? IC.moon : IC.sun;

  // localize static chrome
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    node.textContent = t(node.getAttribute('data-i18n'));
  });
  document.title = t('app.title');
}

// ============================================================
//  Views
// ============================================================

function viewHome() {
  const cards = TOPICS.map((tp) => `
    <button class="card" data-action="topic" data-topic="${tp.id}" style="--c:${tp.accent}">
      <span class="mono">${tp.mono}</span>
      <h3>${escapeHtml(tr(tp.title))}</h3>
      <p class="desc">${escapeHtml(tr(tp.desc))}</p>
      <div class="meta"><span>${countLabel(tp.count)}</span><span class="arrow">${IC.arrowR}</span></div>
    </button>`).join('');

  mount(`
    <section class="hero">
      <h1>${escapeHtml(t('app.title'))}</h1>
      <p>${escapeHtml(t('app.subtitle'))}</p>
      <span class="tagline">${escapeHtml(t('app.tagline'))}</span>
    </section>
    <h2 class="section-label">${t('home.tracks')}</h2>
    <div class="grid">${cards}</div>
  `);
}

function viewLoading() {
  mount(`<div class="state"><div class="spinner"></div>${t('state.loading')}</div>`);
}

function viewError() {
  mount(`
    <div class="state">
      <p>${escapeHtml(t('state.error'))}</p>
      <p class="hint">${escapeHtml(t('state.error.hint'))}</p>
      <p style="margin-top:18px"><button class="btn" data-action="nav" data-href="#/">${t('result.home')}</button></p>
    </div>`);
}

async function viewSetup(topicId) {
  const meta = topicById(topicId);
  if (!meta) return viewHome();
  viewLoading();
  let questions;
  try { questions = await loadQuestions(topicId); } catch (e) { return viewError(); }

  const counts = difficultyCounts(questions);
  // keep current selection valid for this topic
  if (counts[setupState.difficulty] === 0) setupState.difficulty = 'all';
  const selectable = counts[setupState.difficulty] || 0;

  const chip = (value, label) => {
    const n = counts[value] || 0;
    const on = setupState.difficulty === value ? ' on' : '';
    const dis = n === 0 ? ' disabled' : '';
    return `<button class="chip${on}" data-action="diff" data-value="${value}"${dis}>${label}<span class="count">${n}</span></button>`;
  };

  mount(`
    <button class="back-link" data-action="nav" data-href="#/">${IC.arrowL} ${t('common.back')}</button>
    <div class="panel">
      <div class="setup-head" style="--c:${meta.accent}">
        <span class="mono">${meta.mono}</span>
        <div>
          <h2>${escapeHtml(tr(meta.title))}</h2>
          <p class="desc">${escapeHtml(tr(meta.desc))}</p>
        </div>
      </div>

      <div class="field">
        <label>${t('setup.difficulty')}</label>
        <div class="chips">
          ${chip('all', t('setup.diff.all'))}
          ${chip('junior', 'Junior')}
          ${chip('middle', 'Middle')}
          ${chip('senior', 'Senior')}
        </div>
      </div>

      <div class="switch-row">
        <div>
          <div class="switch-label">${t('setup.shuffle.label')}</div>
          <div class="switch-sub">${t('setup.shuffle.sub')}</div>
        </div>
        <button class="switch ${setupState.shuffle ? 'on' : ''}" data-action="shuffle" role="switch" aria-checked="${setupState.shuffle}"></button>
      </div>

      <div class="setup-actions">
        <button class="btn btn-primary" data-action="start" data-topic="${topicId}" ${selectable === 0 ? 'disabled' : ''}>
          ${t('setup.start')} · ${selectable}
        </button>
      </div>
      ${selectable === 0 ? `<p class="hint" style="margin-top:14px">${t('setup.empty')}</p>` : ''}
    </div>
  `);
}

function refsHtml(q) {
  if (!q.refs || !q.refs.length) return '';
  const items = q.refs.map((r) =>
    `<li><a href="${escapeHtml(r.url)}" target="_blank" rel="noopener">${escapeHtml(r.title)}</a></li>`).join('');
  return `<div class="refs"><h4>${t('quiz.refs')}</h4><ul>${items}</ul></div>`;
}

function codeHtml(code) {
  if (!code || !code.src) return '';
  const lang = code.lang || '';
  return `<div class="code-block">
    ${lang ? `<div class="code-lang">${escapeHtml(lang)}</div>` : ''}
    <pre><code class="language-${escapeHtml(lang)}">${escapeHtml(code.src)}</code></pre>
  </div>`;
}

function viewQuiz(topicId) {
  if (!session || session.topicId !== topicId || !session.questions.length) {
    navigate('#/t/' + topicId);
    return;
  }
  const meta = topicById(topicId);
  const total = session.questions.length;
  const q = session.questions[session.index];
  const a = session.answers[session.index];
  const isMulti = q.type === 'multiple';
  const progress = ((session.index + (a.checked ? 1 : 0)) / total) * 100;

  const options = q.options.map((o) => {
    const selected = a.selected.includes(o.id);
    const correct = q.correct.includes(o.id);
    let cls = 'option';
    let res = '';
    if (a.checked) {
      if (correct) { cls += ' correct'; res = '✓'; }
      else if (selected) { cls += ' wrong'; res = '✕'; }
    } else if (selected) { cls += ' selected'; }
    return `<button class="${cls}" data-type="${q.type}" data-action="select" data-id="${o.id}" ${a.checked ? 'disabled' : ''}>
      <span class="marker">${o.id.toUpperCase()}</span>
      <span class="opt-text">${renderInline(tr(o.text))}</span>
      ${res ? `<span class="res-ic">${res}</span>` : ''}
    </button>`;
  }).join('');

  const reveal = a.checked ? `
    <div class="verdict ${a.correct ? 'ok' : 'no'}">${a.correct ? '✓ ' + t('quiz.correct') : '✕ ' + t('quiz.incorrect')}</div>
    <div class="explain">
      <h4>${t('quiz.explanation')}</h4>
      <div class="md">${renderMarkdown(tr(q.explanation))}</div>
      ${refsHtml(q)}
    </div>` : '';

  const action = a.checked
    ? `<button class="btn btn-primary" data-action="next">${session.index === total - 1 ? t('quiz.finish') : t('quiz.next')} ${IC.arrowR}</button>`
    : `<button class="btn btn-primary" data-action="check" ${a.selected.length === 0 ? 'disabled' : ''}>${t('quiz.check')}</button>`;

  mount(`
    <div class="quiz-top">
      <div><span class="q-count">${session.index + 1} / ${total}</span> <span class="q-topic">· ${escapeHtml(tr(meta.title))}</span></div>
      <button class="back-link" data-action="nav" data-href="#/">${t('quiz.exit')}</button>
    </div>
    <div class="progress"><span style="width:${progress}%"></span></div>
    <div class="panel">
      <span class="badge ${q.difficulty}">${q.difficulty}</span>
      <div class="question-text md">${renderInline(tr(q.q))}</div>
      ${codeHtml(q.code)}
      <p class="hint">${isMulti ? t('quiz.multiple') : t('quiz.single')}</p>
      <div class="options">${options}</div>
      ${reveal}
      <div class="quiz-actions">${action}</div>
    </div>
  `);
  highlightWithin(appEl);
}

function viewResult(topicId) {
  if (!session || session.topicId !== topicId) { navigate('#/'); return; }
  const meta = topicById(topicId);
  const total = session.questions.length;
  const correct = scoreOf(session);
  const pct = total ? Math.round((correct / total) * 100) : 0;
  const msg = pct >= 80 ? t('result.msg.high') : pct >= 50 ? t('result.msg.mid') : t('result.msg.low');

  const R = 58, C = 2 * Math.PI * R;

  const optText = (q, id) => {
    const o = q.options.find((x) => x.id === id);
    return id.toUpperCase() + '. ' + (o ? tr(o.text) : '?');
  };

  const review = session.questions.map((q, i) => {
    const a = session.answers[i];
    const your = a.selected.length ? a.selected.map((id) => optText(q, id)).join('; ') : t('result.noAnswer');
    const right = q.correct.map((id) => optText(q, id)).join('; ');
    return `
      <div class="review-item" data-ri="${i}">
        <button class="review-q" data-action="review-toggle" data-ri="${i}">
          <span class="ic ${a.correct ? 'ok' : 'no'}">${a.correct ? '✓' : '✕'}</span>
          <span class="q-txt">${renderInline(tr(q.q))}</span>
          <span class="chev">${IC.chevron}</span>
        </button>
        <div class="review-body">
          <div class="ans-line"><b>${t('result.yourAnswer')}:</b> ${escapeHtml(your)}</div>
          <div class="ans-line"><b>${t('result.correctAnswer')}:</b> ${escapeHtml(right)}</div>
          <div class="explain"><h4>${t('quiz.explanation')}</h4><div class="md">${renderMarkdown(tr(q.explanation))}</div>${refsHtml(q)}</div>
        </div>
      </div>`;
  }).join('');

  mount(`
    <button class="back-link" data-action="nav" data-href="#/">${IC.arrowL} ${t('result.home')}</button>
    <div class="panel">
      <div class="result-hero">
        <div class="ring">
          <svg viewBox="0 0 132 132">
            <defs><linearGradient id="ringgrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--accent-2)"/>
            </linearGradient></defs>
            <circle class="track" cx="66" cy="66" r="${R}" fill="none" stroke-width="11"/>
            <circle class="fill" cx="66" cy="66" r="${R}" fill="none" stroke-width="11"
              stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${C.toFixed(1)}"/>
          </svg>
          <div class="label"><div class="pct">${pct}%<small>${correct} / ${total}</small></div></div>
        </div>
        <div class="result-copy">
          <h2>${escapeHtml(tr(meta.title))}</h2>
          <p>${correct} / ${total} · ${t('result.score.label')}</p>
          <p style="margin-top:6px">${escapeHtml(msg)}</p>
        </div>
      </div>
      <div class="result-actions">
        <button class="btn btn-primary" data-action="retry" data-topic="${topicId}">${t('result.retry')}</button>
        <button class="btn" data-action="nav" data-href="#/">${t('result.home')}</button>
      </div>
      <h3 class="section-label" style="margin-top:6px">${t('result.review')}</h3>
      <div class="review-list">${review}</div>
    </div>
  `);

  // animate the score ring
  const fill = appEl.querySelector('.ring .fill');
  if (fill) {
    const off = C * (1 - pct / 100);
    requestAnimationFrame(() => { fill.style.strokeDashoffset = off.toFixed(1); });
  }
}

// ============================================================
//  Quiz interactions
// ============================================================

function selectOption(id) {
  const a = session.answers[session.index];
  const q = session.questions[session.index];
  if (a.checked) return;
  if (q.type === 'multiple') {
    const i = a.selected.indexOf(id);
    if (i >= 0) a.selected.splice(i, 1); else a.selected.push(id);
  } else {
    a.selected = [id];
  }
  render();
}

function checkAnswer() {
  const a = session.answers[session.index];
  const q = session.questions[session.index];
  if (a.checked || a.selected.length === 0) return;
  a.checked = true;
  a.correct = answersEqual(q.correct, a.selected);
  render();
}

function nextQuestion() {
  const total = session.questions.length;
  if (session.index >= total - 1) {
    navigate('#/r/' + session.topicId);
  } else {
    session.index++;
    render();
    scrollTop();
  }
}

function startQuiz(topicId) {
  const base = questionCache[topicId] || [];
  let qs = filterByDifficulty(base, setupState.difficulty);
  if (setupState.shuffle) qs = shuffle(qs);
  if (!qs.length) return;
  session = createSession(topicId, qs, setupState.difficulty);
  session.shuffle = setupState.shuffle;
  navigate('#/q/' + topicId);
}

function retryQuiz(topicId) {
  const base = questionCache[topicId] || [];
  const diff = session ? session.difficulty : setupState.difficulty;
  const shuf = session ? session.shuffle : setupState.shuffle;
  let qs = filterByDifficulty(base, diff);
  if (shuf) qs = shuffle(qs);
  session = createSession(topicId, qs, diff);
  session.shuffle = shuf;
  navigate('#/q/' + topicId);
}

// ============================================================
//  Routing
// ============================================================

function parseHash() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (!parts.length) return { name: 'home' };
  const [k, id] = parts;
  if (k === 't' && id) return { name: 'setup', id };
  if (k === 'q' && id) return { name: 'quiz', id };
  if (k === 'r' && id) return { name: 'result', id };
  return { name: 'home' };
}

function navigate(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

async function render() {
  const route = parseHash();
  if (route.name === 'home') return viewHome();
  if (route.name === 'setup') return viewSetup(route.id);
  if (route.name === 'quiz') return viewQuiz(route.id);
  if (route.name === 'result') return viewResult(route.id);
  return viewHome();
}

// ============================================================
//  Wiring
// ============================================================

// single delegated click handler for everything inside #app
appEl.addEventListener('click', (e) => {
  const target = e.target.closest('[data-action]');
  if (!target) return;
  const action = target.getAttribute('data-action');
  switch (action) {
    case 'nav': navigate(target.getAttribute('data-href')); break;
    case 'topic': navigate('#/t/' + target.getAttribute('data-topic')); break;
    case 'diff':
      if (target.hasAttribute('disabled')) break;
      setupState.difficulty = target.getAttribute('data-value');
      render();
      break;
    case 'shuffle': setupState.shuffle = !setupState.shuffle; render(); break;
    case 'start': startQuiz(target.getAttribute('data-topic')); break;
    case 'select': selectOption(target.getAttribute('data-id')); break;
    case 'check': checkAnswer(); break;
    case 'next': nextQuestion(); break;
    case 'retry': retryQuiz(target.getAttribute('data-topic')); break;
    case 'review-toggle': {
      const item = target.closest('.review-item');
      if (item) {
        item.classList.toggle('open');
        if (item.classList.contains('open')) highlightWithin(item);
      }
      break;
    }
    default: break;
  }
});

// keyboard shortcuts during a quiz: 1-9 select, Enter check/next
document.addEventListener('keydown', (e) => {
  if (parseHash().name !== 'quiz' || !session) return;
  if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
  const a = session.answers[session.index];
  const q = session.questions[session.index];
  if (/^[1-9]$/.test(e.key)) {
    const idx = parseInt(e.key, 10) - 1;
    if (!a.checked && q.options[idx]) { selectOption(q.options[idx].id); e.preventDefault(); }
  } else if (e.key === 'Enter') {
    if (!a.checked && a.selected.length) { checkAnswer(); e.preventDefault(); }
    else if (a.checked) { nextQuestion(); e.preventDefault(); }
  }
});

langBtn.addEventListener('click', toggleLang);
themeBtn.addEventListener('click', toggleTheme);
onLangChange(() => { renderControls(); render(); });
onThemeChange(() => { renderControls(); });
window.addEventListener('hashchange', render);

// ---------- bootstrap ----------
(async function init() {
  renderControls();
  viewLoading();
  try {
    const res = await fetch('data/topics.json', { cache: 'no-cache' });
    TOPICS = await res.json();
  } catch (e) {
    return viewError();
  }
  render();
})();
