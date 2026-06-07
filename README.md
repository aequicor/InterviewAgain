# Собеседование, снова · Interview, Again

Спокойный тренажёр для подготовки к собеседованию по Android-разработке.
Тесты с подробным разбором и примерами кода, тёмная/светлая тема, русский и английский языки.

> A calm interview-prep trainer for Android engineers. Quizzes with detailed explanations and code, dark/light theme, Russian & English.

## Возможности · Features

- **Направления / Tracks:** Android · Kotlin/Java · Jetpack Compose · Безопасность (Security)
- 64 вопроса с подробным разбором и иллюстративным кодом / 64 questions with detailed explanations and code
- Выбор сложности (Junior / Middle / Senior) и перемешивание / difficulty filter & shuffle
- Мгновенная проверка ответа + разбор / instant feedback + explanation
- Итоговый результат с разбором всех ответов / final score with full answer review
- 🌗 Тёмная / светлая тема, 🌐 RU / EN — переключаются тоглами в шапке
- Без сборки и зависимостей — чистый HTML/CSS/ES-модули / no build, no framework
- Подсветка синтаксиса через highlight.js (CDN, опционально)

## Запуск локально · Run locally

Сайт использует `fetch` для загрузки вопросов, поэтому открывать `index.html` напрямую
(`file://`) нельзя — нужен локальный сервер:

```bash
# любой из вариантов:
python -m http.server 8000
# или
npx serve .
```

Затем откройте <http://localhost:8000>.

## Деплой на GitHub Pages · Deploy

1. Создайте репозиторий и запушьте содержимое этой папки в ветку `main`.
2. **Settings → Pages → Build and deployment → Source: Deploy from a branch.**
3. Branch: `main`, folder: `/ (root)`. Save.
4. Через минуту сайт будет доступен по адресу `https://<username>.github.io/<repo>/`.

Файл `.nojekyll` уже добавлен, чтобы GitHub Pages отдавал файлы как есть.

## Структура · Structure

```
index.html            точка входа / entry point
css/styles.css        темы (dark/light) и весь стиль / theming + styles
js/
  app.js              роутинг, экраны, взаимодействие / router, views, interactions
  i18n.js             строки интерфейса RU/EN / UI strings
  theme.js            тема dark/light / theme state
  quiz.js             логика теста / quiz logic
  markdown.js         мини-рендер Markdown для разборов / tiny markdown renderer
data/
  topics.json         список направлений / track registry
  android.json        \
  kotlin-java.json     }  банки вопросов / question banks
  compose.json        /
  security.json       /
assets/favicon.svg
```

## Добавить вопросы или новое направление · Add questions / a new track

- **Новые вопросы:** добавьте объект в соответствующий `data/<topic>.json` (схема — см. ниже).
- **Новое направление:** добавьте запись в `data/topics.json` (`id`, `file`, `mono`, `accent`,
  `count`, `title`, `desc`) и создайте файл `data/<id>.json`. Интерфейс подхватит его автоматически.

Схема вопроса / question schema:

```jsonc
{
  "id": "and-core-1",
  "difficulty": "junior | middle | senior",
  "type": "single | multiple",
  "q":   { "ru": "Текст вопроса", "en": "Question text" },
  "options": [ { "id": "a", "text": { "ru": "…", "en": "…" } } ],
  "correct": ["a"],                 // id(s) верных вариантов
  "explanation": { "ru": "Разбор (Markdown)", "en": "Explanation (Markdown)" },
  "code": { "lang": "kotlin", "src": "…" },   // или null
  "refs": [ { "title": "Docs", "url": "https://…" } ]
}
```

---

✦ Сделано с заботой · Aequicor
