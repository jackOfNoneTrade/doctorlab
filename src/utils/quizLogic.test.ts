import test from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE_DECK } from '../data/sampleDeck';
import {
  createQuizSession,
  evaluateSession,
  filterDecks,
  getWrongRawQuestions,
  isQuestionCorrect,
  parseBackupJson,
  parseDeckJson,
  shuffleArray,
  slugify,
  stripCodeFences,
  toggleQuestionSelection,
} from './quizLogic';

test('stripCodeFences strips markdown json code blocks cleanly', () => {
  const fenced = '```json\n{"title": "Test"}\n```';
  assert.equal(stripCodeFences(fenced), '{"title": "Test"}');

  const plainFenced = '```\n[1, 2, 3]\n```';
  assert.equal(stripCodeFences(plainFenced), '[1, 2, 3]');
});

test('parseDeckJson parses valid fenced JSON and normalizes single & multiple choice', () => {
  const raw = `\`\`\`json
  {
    "title": "Đề thử nghiệm",
    "subject": "Kiến trúc máy tính",
    "description": "Chương 1",
    "questions": [
      {
        "question": "Câu 1?",
        "type": "single",
        "options": ["A", "B", "C", "D"],
        "correct": [1],
        "explanation": "Vì B đúng"
      },
      {
        "question": "Câu 2?",
        "options": ["A", "B", "C", "D"],
        "correct": [3, 0, 0]
      }
    ]
  }
  \`\`\``;

  const deck = parseDeckJson(raw);
  assert.equal(deck.title, 'Đề thử nghiệm');
  assert.equal(deck.subject, 'Kiến trúc máy tính');
  assert.equal(deck.questions.length, 2);
  assert.equal(deck.questions[0].type, 'single');
  assert.deepEqual(deck.questions[0].correct, [1]);
  assert.equal(deck.questions[1].type, 'multiple');
  assert.deepEqual(deck.questions[1].correct, [0, 3]);
});

test('parseDeckJson rejects invalid JSON and out-of-range answer indices', () => {
  assert.throws(() => parseDeckJson(''), /Vui lòng dán/);
  assert.throws(() => parseDeckJson('{bad json'), /Lỗi cú pháp JSON/);
  assert.throws(() => parseDeckJson('{"title":"Empty","questions":[]}'), /Thiếu mảng/);
  assert.throws(
    () =>
      parseDeckJson(
        JSON.stringify({
          title: 'Bad Index',
          questions: [{ question: 'Q?', options: ['A', 'B'], correct: [5] }],
        }),
      ),
    /không hợp lệ/,
  );
});

test('parseBackupJson supports both single deck object and array of decks', () => {
  const single = parseBackupJson(JSON.stringify(SAMPLE_DECK));
  assert.equal(single.length, 1);
  assert.equal(single[0].questions.length, 31);

  const multiple = parseBackupJson(JSON.stringify([SAMPLE_DECK, SAMPLE_DECK]));
  assert.equal(multiple.length, 2);
});

test('createQuizSession preserves order when shuffling disabled and shuffles deterministically when enabled', () => {
  const sessionNoShuffle = createQuizSession(SAMPLE_DECK, SAMPLE_DECK.questions, {
    mode: 'study',
    shuffleQ: false,
    shuffleA: false,
  });

  assert.equal(sessionNoShuffle.questions.length, 31);
  assert.equal(
    sessionNoShuffle.questions[0].question,
    SAMPLE_DECK.questions[0].question,
  );
  assert.equal(sessionNoShuffle.questions[20].isMultiple, true);

  let seed = 0.25;
  const deterministicRng = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const shuffled = shuffleArray([1, 2, 3, 4, 5], deterministicRng);
  assert.equal(shuffled.length, 5);
  assert.notDeepEqual(shuffled, [1, 2, 3, 4, 5]);
});

test('toggleQuestionSelection handles single, multiple, and checked study lock', () => {
  const session = createQuizSession(
    SAMPLE_DECK,
    [SAMPLE_DECK.questions[0], SAMPLE_DECK.questions[20]],
    { mode: 'study', shuffleQ: false, shuffleA: false },
  );

  // Single choice replaces selection
  let qSingle = toggleQuestionSelection(session.questions[0], 0, 'study');
  assert.deepEqual(qSingle.selected, [0]);
  qSingle = toggleQuestionSelection(qSingle, 1, 'study');
  assert.deepEqual(qSingle.selected, [1]);
  assert.equal(isQuestionCorrect(qSingle), true);

  // Locked after checking in study mode
  const checkedSingle = { ...qSingle, checked: true };
  const afterLockClick = toggleQuestionSelection(checkedSingle, 2, 'study');
  assert.deepEqual(afterLockClick.selected, [1]);

  // Multiple choice toggles options independently
  let qMulti = toggleQuestionSelection(session.questions[1], 0, 'study');
  qMulti = toggleQuestionSelection(qMulti, 3, 'study');
  assert.equal(isQuestionCorrect(qMulti), true);
  qMulti = toggleQuestionSelection(qMulti, 0, 'study');
  assert.deepEqual(qMulti.selected, [3]);
  assert.equal(isQuestionCorrect(qMulti), false);
});

test('evaluateSession and getWrongRawQuestions compute 10-point score accurately', () => {
  const subset = SAMPLE_DECK.questions.slice(0, 4);
  const session = createQuizSession(SAMPLE_DECK, subset, {
    mode: 'exam',
    shuffleQ: false,
    shuffleA: false,
  });

  // Answer first 3 correctly, 4th wrongly
  session.questions[0].selected = [1]; // correct
  session.questions[1].selected = [1]; // correct
  session.questions[2].selected = [1]; // correct
  session.questions[3].selected = [0]; // wrong (correct is 1)

  const summary = evaluateSession(session);
  assert.equal(summary.correctCount, 3);
  assert.equal(summary.wrongCount, 1);
  assert.equal(summary.total, 4);
  assert.equal(summary.percentage, 75);
  assert.equal(summary.score10, 7.5);
  assert.equal(summary.score10Formatted, '7.5');

  const wrong = getWrongRawQuestions(session);
  assert.equal(wrong.length, 1);
  assert.equal(wrong[0].question, subset[3].question);
});

test('filterDecks and slugify handle Vietnamese diacritics properly', () => {
  assert.equal(slugify('Tư tưởng Hồ Chí Minh — Đề 1'), 'tu-tuong-ho-chi-minh-de-1');
  assert.equal(filterDecks([SAMPLE_DECK], 'hồ chí minh').length, 1);
  assert.equal(filterDecks([SAMPLE_DECK], 'không tồn tại').length, 0);
});
