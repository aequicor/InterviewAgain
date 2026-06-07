// Pure quiz logic — no DOM. Session state, filtering, scoring.

export const DIFFICULTIES = ['junior', 'middle', 'senior'];

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function filterByDifficulty(questions, difficulty) {
  return difficulty === 'all' ? questions.slice() : questions.filter((q) => q.difficulty === difficulty);
}

export function difficultyCounts(questions) {
  const counts = { all: questions.length, junior: 0, middle: 0, senior: 0 };
  for (const q of questions) if (counts[q.difficulty] != null) counts[q.difficulty]++;
  return counts;
}

// compare two arrays of option ids as sets
export function answersEqual(correct, selected) {
  if (!Array.isArray(correct) || !Array.isArray(selected)) return false;
  if (correct.length !== selected.length) return false;
  const c = correct.slice().sort();
  const s = selected.slice().sort();
  return c.every((v, i) => v === s[i]);
}

export function createSession(topicId, questions, difficulty) {
  return {
    topicId,
    difficulty,
    questions,
    index: 0,
    // per-question state: { selected: string[], checked: boolean, correct: boolean }
    answers: questions.map(() => ({ selected: [], checked: false, correct: false })),
  };
}

export function scoreOf(session) {
  return session.answers.reduce((n, a) => n + (a && a.correct ? 1 : 0), 0);
}
