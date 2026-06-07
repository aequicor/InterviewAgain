// Internationalization: RU/EN UI strings + language state.
// Question content carries its own {ru,en} fields and is resolved with tr().

const DICT = {
  ru: {
    'app.title': 'Собеседование, снова',
    'app.subtitle': 'Тренажёр для подготовки к собеседованию по Android-разработке. Тесты с подробным разбором и примерами кода.',
    'app.tagline': '✦ Спокойно. По делу. С разбором.',

    'home.tracks': 'Направления',

    'card.start': 'Начать',

    'setup.difficulty': 'Сложность',
    'setup.diff.all': 'Все',
    'setup.shuffle.label': 'Перемешать вопросы',
    'setup.shuffle.sub': 'Случайный порядок при каждом прохождении',
    'setup.start': 'Начать тест',
    'setup.empty': 'Для выбранной сложности вопросов пока нет.',
    'common.back': 'Назад',

    'quiz.single': 'Выберите один вариант',
    'quiz.multiple': 'Выберите все верные варианты',
    'quiz.check': 'Проверить',
    'quiz.next': 'Дальше',
    'quiz.finish': 'Показать результат',
    'quiz.correct': 'Верно',
    'quiz.incorrect': 'Неверно',
    'quiz.explanation': 'Разбор',
    'quiz.refs': 'Источники',
    'quiz.exit': 'Выйти',

    'result.title': 'Результат',
    'result.retry': 'Пройти заново',
    'result.home': 'К направлениям',
    'result.review': 'Разбор ответов',
    'result.yourAnswer': 'Ваш ответ',
    'result.correctAnswer': 'Верный ответ',
    'result.noAnswer': '— не отвечено —',
    'result.score.label': 'верно',
    'result.msg.high': 'Отличный результат! Вы готовы.',
    'result.msg.mid': 'Хорошо, но есть что подтянуть.',
    'result.msg.low': 'Есть над чем поработать — пройдите разбор.',

    'state.loading': 'Загрузка…',
    'state.error': 'Не удалось загрузить вопросы.',
    'state.error.hint': 'Откройте сайт через локальный сервер или GitHub Pages — напрямую из файла данные не загружаются.',

    'aria.theme': 'Переключить тему',
    'aria.lang': 'Сменить язык',
    'footer.made': 'Сделано с заботой',
  },
  en: {
    'app.title': 'Interview, Again',
    'app.subtitle': 'A practice trainer for Android engineering interviews. Quizzes with detailed explanations and code examples.',
    'app.tagline': '✦ Calm. Focused. With explanations.',

    'home.tracks': 'Tracks',

    'card.start': 'Start',

    'setup.difficulty': 'Difficulty',
    'setup.diff.all': 'All',
    'setup.shuffle.label': 'Shuffle questions',
    'setup.shuffle.sub': 'Random order on every attempt',
    'setup.start': 'Start quiz',
    'setup.empty': 'No questions for this difficulty yet.',
    'common.back': 'Back',

    'quiz.single': 'Choose one answer',
    'quiz.multiple': 'Select all that apply',
    'quiz.check': 'Check',
    'quiz.next': 'Next',
    'quiz.finish': 'See result',
    'quiz.correct': 'Correct',
    'quiz.incorrect': 'Incorrect',
    'quiz.explanation': 'Explanation',
    'quiz.refs': 'References',
    'quiz.exit': 'Exit',

    'result.title': 'Result',
    'result.retry': 'Try again',
    'result.home': 'Back to tracks',
    'result.review': 'Answer review',
    'result.yourAnswer': 'Your answer',
    'result.correctAnswer': 'Correct answer',
    'result.noAnswer': '— not answered —',
    'result.score.label': 'correct',
    'result.msg.high': 'Great score! You are ready.',
    'result.msg.mid': 'Good — a few things to brush up on.',
    'result.msg.low': 'Some work to do — go through the review.',

    'state.loading': 'Loading…',
    'state.error': 'Failed to load questions.',
    'state.error.hint': 'Open the site via a local server or GitHub Pages — data cannot be fetched directly from a file.',

    'aria.theme': 'Toggle theme',
    'aria.lang': 'Switch language',
    'footer.made': 'Made with care',
  },
};

const LANGS = ['ru', 'en'];
const subs = new Set();

function detect() {
  try {
    const saved = localStorage.getItem('ia-lang');
    if (LANGS.includes(saved)) return saved;
  } catch (e) { /* ignore */ }
  const nav = (navigator.language || 'ru').toLowerCase();
  return nav.indexOf('ru') === 0 ? 'ru' : 'en';
}

let current = detect();

export function getLang() { return current; }

export function setLang(lang) {
  if (!LANGS.includes(lang) || lang === current) return;
  current = lang;
  try { localStorage.setItem('ia-lang', lang); } catch (e) { /* ignore */ }
  document.documentElement.setAttribute('lang', lang);
  subs.forEach((fn) => fn(lang));
}

export function toggleLang() { setLang(current === 'ru' ? 'en' : 'ru'); }

export function onLangChange(fn) { subs.add(fn); return () => subs.delete(fn); }

// translate a UI key, with optional {placeholder} params
export function t(key, params) {
  let s = (DICT[current] && DICT[current][key]) != null ? DICT[current][key] : (DICT.ru[key] != null ? DICT.ru[key] : key);
  if (params) {
    for (const k in params) s = s.split('{' + k + '}').join(String(params[k]));
  }
  return s;
}

// resolve a {ru,en} content object to the active language
export function tr(obj) {
  if (obj == null) return '';
  if (typeof obj === 'string') return obj;
  return obj[current] != null ? obj[current] : (obj.ru != null ? obj.ru : (obj.en != null ? obj.en : ''));
}

// localized "N questions" with Russian plural forms
export function countLabel(n) {
  if (current === 'ru') {
    const m100 = n % 100, m10 = n % 10;
    let word = 'вопросов';
    if (m100 < 11 || m100 > 14) {
      if (m10 === 1) word = 'вопрос';
      else if (m10 >= 2 && m10 <= 4) word = 'вопроса';
    }
    return n + ' ' + word;
  }
  return n + ' ' + (n === 1 ? 'question' : 'questions');
}
