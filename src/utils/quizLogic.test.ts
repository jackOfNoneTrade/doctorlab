import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILT_IN_MI4090_DECKS, MI4090_PACK_VERSION } from '../data/mi4090Decks';
import { BUILT_IN_TTHCM_DECKS } from '../data/tthcmDecks';
import { SAMPLE_DECK } from '../data/sampleDeck';
import type { Deck, MistakeRecord } from '../types/quiz';
import {
  buildDesignUmlDeck,
  buildMistakeBankDeck,
  buildPart2Deck,
  buildTagDeck,
  buildTheoryAllDeck,
  buildTheoryMultiDeck,
  buildTheorySingleDeck,
  buildTopicDeck,
  calculateHarmonicFinal,
  calculateRequiredDtn,
  collectTagsFromDecks,
  collectTopicsFromDecks,
  createQuizSession,
  evaluateSession,
  filterDecks,
  formatCountdown,
  formatInlineMath,
  getHustLetterGrade,
  getWrongRawQuestions,
  isQuestionCorrect,
  isTheoryDeck,
  mergeBuiltInDecks,
  normalizeTags,
  parseBackupJson,
  parseDeckJson,
  scoreQuestion,
  shuffleArray,
  slugify,
  stripCodeFences,
  toggleQuestionSelection,
  updateMistakeBank,
} from './quizLogic';
import { DEFAULT_SUBJECTS, syncSubjectsAndDecks } from './storage';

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

test('parseBackupJson supports MI4090 exams bundle schema (prompt, key/text options, correctAnswers)', () => {
  const mi4090Raw = JSON.stringify({
    exams: [
      {
        examId: 'de-99',
        title: 'Đề 99 — MI4090 Test',
        subtitle: '25 câu test',
        durationMinutes: 50,
        focus: 'SOLID, Decorator',
        questions: [
          {
            id: 'Q991',
            number: 1,
            examId: 'de-99',
            part: 1,
            type: 'single',
            category: 'Thiết kế OOP & SOLID',
            tags: ['SOLID'],
            sourceFile: 'src/EscapeRoom.Core/Demo.cs',
            title: 'Test Q1',
            prompt: 'Câu hỏi test?',
            code: 'int x = 1;',
            options: [
              { key: 'A', text: 'Một' },
              { key: 'B', text: 'Hai' },
              { key: 'C', text: 'Ba' },
              { key: 'D', text: 'Bốn' },
            ],
            correctAnswers: ['B'],
            hint: 'Gợi ý test',
            shortExplanation: 'Ngắn gọn test',
            detailedExplanation: 'Chi tiết test',
          },
          {
            id: 'Q992',
            number: 2,
            examId: 'de-99',
            part: 2,
            type: 'multiple',
            category: 'Delegate & Event',
            prompt: 'Chọn nhiều ý đúng?',
            options: [
              { key: 'A', text: 'Ý A' },
              { key: 'B', text: 'Ý B' },
              { key: 'C', text: 'Ý C' },
              { key: 'D', text: 'Ý D' },
              { key: 'E', text: 'Ý E' },
              { key: 'F', text: 'Ý F' },
            ],
            correctAnswers: ['A', 'C', 'E'],
            shortExplanation: 'A, C, E đúng.',
          },
        ],
      },
    ],
  });

  const decks = parseBackupJson(mi4090Raw);
  assert.equal(decks.length, 1);
  assert.equal(decks[0].examId, 'de-99');
  assert.equal(decks[0].durationMinutes, 50);
  assert.equal(decks[0].questions.length, 2);
  assert.equal(decks[0].questions[0].id, 'Q991');
  assert.deepEqual(decks[0].questions[0].correct, [1]);
  assert.equal(decks[0].questions[0].code, 'int x = 1;');
  assert.equal(decks[0].questions[0].hint, 'Gợi ý test');
  assert.equal(decks[0].questions[1].type, 'multiple');
  assert.deepEqual(decks[0].questions[1].correct, [0, 2, 4]);
});

test('parseDeckJson rejects invalid JSON and out-of-range answer indices', () => {
  assert.throws(() => parseDeckJson(''), /Vui lòng dán/);
  assert.throws(() => parseDeckJson('{bad json'), /Lỗi cú pháp JSON/);
  assert.throws(
    () => parseDeckJson('{"title":"Empty","questions":[]}'),
    /Thiếu mảng/,
  );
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
  const sessionNoShuffle = createQuizSession(
    SAMPLE_DECK,
    SAMPLE_DECK.questions,
    {
      mode: 'study',
      shuffleQ: false,
      shuffleA: false,
    },
  );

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

  let qSingle = toggleQuestionSelection(session.questions[0], 0, 'study');
  assert.deepEqual(qSingle.selected, [0]);
  qSingle = toggleQuestionSelection(qSingle, 1, 'study');
  assert.deepEqual(qSingle.selected, [1]);
  assert.equal(isQuestionCorrect(qSingle), true);

  const checkedSingle = { ...qSingle, checked: true };
  const afterLockClick = toggleQuestionSelection(checkedSingle, 2, 'study');
  assert.deepEqual(afterLockClick.selected, [1]);

  let qMulti = toggleQuestionSelection(session.questions[1], 0, 'study');
  qMulti = toggleQuestionSelection(qMulti, 3, 'study');
  assert.equal(isQuestionCorrect(qMulti), true);
  qMulti = toggleQuestionSelection(qMulti, 0, 'study');
  assert.deepEqual(qMulti.selected, [3]);
  assert.equal(isQuestionCorrect(qMulti), false);
});

test('scoreQuestion & evaluateSession handle Part II strict vs partial scoring accurately', () => {
  const deck = BUILT_IN_MI4090_DECKS[0];
  assert.ok(deck && deck.questions.length === 25);

  const p1A = deck.questions.find((q) => q.part === 1)!;
  const p1B = deck.questions.filter((q) => q.part === 1)[1]!;
  const p2With4 = deck.questions.find(
    (q) => q.part === 2 && q.correct.length === 4,
  )!;
  const p2Other = deck.questions.filter(
    (q) => q.part === 2 && q.correct.length === 4,
  )[1]!;

  const strictSession = createQuizSession(
    deck,
    [p1A, p1B, p2With4, p2Other],
    {
      mode: 'exam',
      scoringPolicy: 'strict',
      shuffleQ: false,
      shuffleA: false,
    },
  );

  // 2 Part I correct
  strictSession.questions[0].selected = [...p1A.correct];
  strictSession.questions[1].selected = [...p1B.correct];
  // Part II #1: select 2 of 4 correct -> 0 strict, 0.5 partial
  strictSession.questions[2].selected = p2With4.correct.slice(0, 2);
  // Part II #2: select 3 correct + 1 wrong -> 0 strict, (3-1)/4 = 0.5 partial
  const wrongIdx = [0, 1, 2, 3, 4, 5].find((i) => !p2Other.correct.includes(i))!;
  strictSession.questions[3].selected = [...p2Other.correct.slice(0, 3), wrongIdx];

  const strictRes = evaluateSession(strictSession);
  assert.equal(strictRes.correctCount, 2);
  assert.equal(strictRes.partialCount, 0);
  assert.equal(strictRes.score10, 5.0);
  assert.equal(strictRes.byPart.part1.correct, 2);
  assert.equal(strictRes.byPart.part2.correct, 0);

  const partialSession = { ...strictSession, scoringPolicy: 'partial' as const };
  assert.equal(scoreQuestion(partialSession.questions[2], 'partial').score, 0.5);
  assert.equal(scoreQuestion(partialSession.questions[3], 'partial').score, 0.5);

  const partialRes = evaluateSession(partialSession);
  assert.equal(partialRes.correctCount, 2);
  assert.equal(partialRes.partialCount, 2);
  assert.equal(partialRes.earnedPoints, 3.0);
  assert.equal(partialRes.score10, 7.5);
  assert.equal(partialRes.score10Formatted, '7.5');
});

test('BUILT_IN_MI4090_DECKS integrity: exact 16 exams, 400 unique Qs (Q001..Q400), 264 P1 + 136 P2, 4 theory decks (100 Qs: 60 P1 + 40 P2)', () => {
  assert.equal(MI4090_PACK_VERSION, 4);
  assert.equal(BUILT_IN_MI4090_DECKS.length, 16);

  const seenIds = new Set<string>();
  let part1Count = 0;
  let part2Count = 0;
  let theoryDeckCount = 0;
  let theoryPart1Count = 0;
  let theoryPart2Count = 0;

  BUILT_IN_MI4090_DECKS.forEach((deck, deckIdx) => {
    const expectedExamId = `de-${String(deckIdx + 1).padStart(2, '0')}`;
    assert.equal(deck.examId, expectedExamId);
    assert.equal(deck.builtIn, true);
    assert.equal(deck.builtInVersion, 4);
    assert.equal(deck.questions.length, 25);

    const isTheory = deckIdx >= 12;
    assert.equal(isTheoryDeck(deck), isTheory);
    if (isTheory) theoryDeckCount++;

    let deckP1 = 0;
    let deckP2 = 0;

    for (const q of deck.questions) {
      assert.ok(q.id && q.id.trim().length > 0, 'Missing question id');
      assert.ok(!seenIds.has(q.id), `Duplicate question id: ${q.id}`);
      seenIds.add(q.id);

      assert.ok(
        q.hint && q.hint.trim().length > 0,
        `Missing hint for ${q.id}`,
      );
      assert.ok(
        q.shortExplanation && q.shortExplanation.trim().length > 0,
        `Missing shortExplanation for ${q.id}`,
      );
      assert.ok(
        q.detailedExplanation && q.detailedExplanation.trim().length > 0,
        `Missing detailedExplanation for ${q.id}`,
      );

      if (q.part === 1) {
        part1Count++;
        deckP1++;
        if (isTheory) theoryPart1Count++;
        assert.equal(q.type, 'single', `${q.id} should be single`);
        assert.equal(q.options.length, 4, `${q.id} Part I must have 4 options`);
        assert.equal(
          q.correct.length,
          1,
          `${q.id} Part I must have 1 correct answer`,
        );
      } else if (q.part === 2) {
        part2Count++;
        deckP2++;
        if (isTheory) theoryPart2Count++;
        assert.equal(q.type, 'multiple', `${q.id} should be multiple`);
        assert.equal(q.options.length, 6, `${q.id} Part II must have 6 options`);
        assert.ok(
          q.correct.length === 3 || q.correct.length === 4,
          `${q.id} Part II must have 3 or 4 correct answers, got ${q.correct.length}`,
        );
      } else {
        assert.fail(`Unexpected part ${q.part} on ${q.id}`);
      }
    }

    if (isTheory) {
      assert.equal(deckP1, 15, `${deck.examId} theory exam must have 15 Part I Qs`);
      assert.equal(deckP2, 10, `${deck.examId} theory exam must have 10 Part II Qs`);
    }
  });

  assert.equal(seenIds.size, 400);
  for (let i = 1; i <= 400; i++) {
    const expectedId = `Q${String(i).padStart(3, '0')}`;
    assert.ok(seenIds.has(expectedId), `Missing expected question ID ${expectedId}`);
  }
  assert.equal(part1Count, 264);
  assert.equal(part2Count, 136);
  assert.equal(theoryDeckCount, 4);
  assert.equal(theoryPart1Count, 60);
  assert.equal(theoryPart2Count, 40);

  const topics = collectTopicsFromDecks(BUILT_IN_MI4090_DECKS);
  assert.equal(topics.length, 12);
  assert.equal(
    topics.reduce((s, t) => s + t.count, 0),
    400,
  );

  const part2Deck = buildPart2Deck(BUILT_IN_MI4090_DECKS);
  assert.equal(part2Deck.questions.length, 136);

  const designDeck = buildDesignUmlDeck(BUILT_IN_MI4090_DECKS);
  assert.ok(designDeck.questions.length >= 57);

  const theoryAllDeck = buildTheoryAllDeck(BUILT_IN_MI4090_DECKS);
  assert.equal(theoryAllDeck.questions.length, 100);
  assert.equal(theoryAllDeck.questions[0].id, 'Q301');
  assert.equal(theoryAllDeck.questions[99].id, 'Q400');

  const theorySingleDeck = buildTheorySingleDeck(BUILT_IN_MI4090_DECKS);
  assert.equal(theorySingleDeck.questions.length, 60);
  assert.ok(theorySingleDeck.questions.every((q) => q.part === 1 && q.type === 'single'));

  const theoryMultiDeck = buildTheoryMultiDeck(BUILT_IN_MI4090_DECKS);
  assert.equal(theoryMultiDeck.questions.length, 40);
  assert.ok(theoryMultiDeck.questions.every((q) => q.part === 2 && q.type === 'multiple'));
});

test('formatInlineMath converts LaTeX expressions cleanly with zero leftover backslashes across entire 400-Q bundle', () => {
  assert.equal(formatInlineMath('\\le 5.0'), '≤ 5.0');
  assert.equal(formatInlineMath('\\ge 2.5'), '≥ 2.5');
  assert.equal(formatInlineMath('4 \\times 4'), '4 × 4');
  assert.equal(formatInlineMath('\\sqrt{3^2 + 4^2} = 5.0'), '√(3² + 4²) = 5.0');
  assert.equal(formatInlineMath('O(N^2)'), 'O(N²)');
  assert.equal(formatInlineMath('\\frac{1}{2} S_{\\text{exp}}'), '1/2 S_exp');
  assert.equal(
    formatInlineMath('\\text{code} = \\sum_{i} (\\text{int})\\text{shapes}[i] \\cdot \\text{shapeCount}^i'),
    'code = ∑_i (int)shapes[i] · shapeCountⁱ',
  );

  // Verify every $...$ span in all 400 questions converts cleanly with zero raw \ or $
  for (const deck of BUILT_IN_MI4090_DECKS) {
    for (const q of deck.questions) {
      const fields = [
        q.question,
        q.hint ?? '',
        q.shortExplanation ?? '',
        q.detailedExplanation ?? '',
        ...q.options,
      ];
      for (const text of fields) {
        const withoutCode = text.replace(/`[^`]+`/g, '');
        const matches = withoutCode.match(/\$[^$\n]+\$/g) ?? [];
        for (const span of matches) {
          const converted = formatInlineMath(span.slice(1, -1));
          assert.ok(
            !converted.includes('\\') && !converted.includes('$'),
            `Unconverted LaTeX artifact in ${q.id}: ${span} => ${converted}`,
          );
        }
      }
    }
  }
});

test('evaluateSession and getWrongRawQuestions compute 10-point score accurately', () => {
  const subset = SAMPLE_DECK.questions.slice(0, 4);
  const session = createQuizSession(SAMPLE_DECK, subset, {
    mode: 'exam',
    shuffleQ: false,
    shuffleA: false,
  });

  session.questions[0].selected = [1];
  session.questions[1].selected = [1];
  session.questions[2].selected = [1];
  session.questions[3].selected = [0];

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

test('Harmonic mean final score & inverse DTN solver & HUST letter grades', () => {
  // 2 * 8 * 9 / (8 + 9) = 144 / 17 = 8.47058...
  const finalScore = calculateHarmonicFinal(8.0, 9.0);
  assert.ok(Math.abs(finalScore - 144 / 17) < 1e-6);
  assert.equal(calculateHarmonicFinal(0, 0), 0);

  // Target 8.5 with DNhom = 9.0 -> DTN = (8.5 * 9) / (18 - 8.5) = 76.5 / 9.5 = 8.05
  const reqA = calculateRequiredDtn(8.5, 9.0);
  assert.equal(reqA, 8.05);

  // Unreachable target 9.5 with DNhom = 4.0 -> null
  assert.equal(calculateRequiredDtn(9.5, 4.0), null);

  // Điểm liệt check (DTN < 3.0 forces F even if harmonic >= 4.0)
  const diemLiet = getHustLetterGrade(4.5, 2.8);
  assert.equal(diemLiet.letter, 'F');
  assert.equal(diemLiet.failedByDiemLiet, true);

  assert.equal(getHustLetterGrade(8.6, 8.2).letter, 'A');
  assert.equal(getHustLetterGrade(8.1, 7.5).letter, 'B+');
  assert.equal(formatCountdown(50 * 60), '50:00');
  assert.equal(formatCountdown(65), '01:05');
});

test('Mistake Bank, Topic Deck Builder, Part II Deck Builder & mergeBuiltInDecks', () => {
  const decks = [...BUILT_IN_MI4090_DECKS, SAMPLE_DECK];
  const topics = collectTopicsFromDecks(decks);
  assert.ok(topics.length >= 2);

  const topicDeck = buildTopicDeck(decks, topics[0].category);
  assert.equal(topicDeck.questions.length, topics[0].count);

  const part2Deck = buildPart2Deck(decks);
  assert.ok(part2Deck.questions.length >= 2);
  assert.ok(part2Deck.questions.every((q) => q.type === 'multiple'));

  // Simulate answering Q0 right and Q1 wrong -> Mistake Bank records Q1
  const miDeck = BUILT_IN_MI4090_DECKS[0];
  const q0 = miDeck.questions[0];
  const q1 = miDeck.questions[1];
  const wrongForQ1 = [0, 1, 2, 3].find((i) => !q1.correct.includes(i))!;

  const session = createQuizSession(miDeck, [q0, q1], {
    mode: 'exam',
    shuffleQ: false,
    shuffleA: false,
  });
  session.questions[0].selected = [...q0.correct];
  session.questions[1].selected = [wrongForQ1];

  let bank: Record<string, MistakeRecord> = {};
  bank = updateMistakeBank(bank, session, 1000);
  assert.equal(Object.keys(bank).length, 1);
  assert.equal(bank[q1.id!].wrongCount, 1);
  assert.equal(bank[q1.id!].mastered, false);

  const mistakeDeck = buildMistakeBankDeck(decks, bank);
  assert.equal(mistakeDeck.questions.length, 1);
  assert.equal(mistakeDeck.questions[0].id, q1.id);

  // Answer Q1 correctly in review -> mastered becomes true
  session.questions[1].selected = [...q1.correct];
  bank = updateMistakeBank(bank, session, 2000);
  assert.equal(bank[q1.id!].mastered, true);
  assert.equal(buildMistakeBankDeck(decks, bank).questions.length, 0);

  // mergeBuiltInDecks preserves bestScore and custom user decks
  const customDeck: Deck = {
    id: 'user_custom_1',
    title: 'Đề tự nhập',
    subject: 'Custom',
    description: 'User deck',
    createdAt: 1,
    bestScore: 9.2,
    questions: [SAMPLE_DECK.questions[0]],
  };
  const storedWithScore: Deck[] = [
    { ...miDeck, bestScore: 8.8 },
    customDeck,
  ];
  const merged = mergeBuiltInDecks(storedWithScore, BUILT_IN_MI4090_DECKS);
  assert.equal(merged.find((d) => d.id === miDeck.id)?.bestScore, 8.8);
  assert.ok(merged.some((d) => d.id === 'user_custom_1'));
});

test('filterDecks and slugify handle Vietnamese diacritics properly', () => {
  assert.equal(
    slugify('Tư tưởng Hồ Chí Minh — Đề 1'),
    'tu-tuong-ho-chi-minh-de-1',
  );
  assert.equal(filterDecks([SAMPLE_DECK], 'hồ chí minh').length, 1);
  assert.equal(filterDecks([SAMPLE_DECK], 'không tồn tại').length, 0);
  assert.equal(filterDecks([SAMPLE_DECK], '', 'TTHCM').length, 1);
  assert.equal(filterDecks([SAMPLE_DECK], '', 'KhongCo').length, 0);
});

test('Multi-subject workspace: normalizeTags, collectTagsFromDecks, buildTagDeck, syncSubjectsAndDecks & tag preservation on merge', () => {
  assert.deepEqual(normalizeTags([' #OOP ', 'oop', 'C#', '', '  #C# ']), [
    'OOP',
    'C#',
  ]);

  const customMathDeck: Deck = {
    id: 'custom_gtp_1',
    title: 'Đề giữa kỳ Giải tích phức',
    subject: 'Giải tích phức',
    tags: ['Giữa kỳ', 'Cauchy'],
    description: 'Ôn tập chương 1-3',
    createdAt: 100,
    bestScore: null,
    questions: [
      {
        question: 'Hàm chỉnh hình thỏa điều kiện gì?',
        type: 'single',
        options: ['Cauchy-Riemann', 'Laplace', 'Euler', 'Fourier'],
        correct: [0],
        explanation: 'Thỏa điều kiện C-R và khả vi thực.',
        tags: ['C-R', 'Chỉnh hình'],
      },
    ],
  };

  const synced = syncSubjectsAndDecks(DEFAULT_SUBJECTS, [
    ...BUILT_IN_MI4090_DECKS.slice(0, 2),
    SAMPLE_DECK,
    customMathDeck,
  ]);

  assert.equal(synced.subjects.length, 3);
  assert.ok(synced.subjects.some((s) => s.name === 'Giải tích phức'));
  const linkedMath = synced.decks.find((d) => d.id === 'custom_gtp_1')!;
  assert.ok(linkedMath.subjectId?.startsWith('subj_'));

  const tags = collectTagsFromDecks([customMathDeck]);
  assert.ok(tags.some((t) => t.tag === 'Cauchy' && t.questionCount === 1));
  assert.ok(tags.some((t) => t.tag === 'C-R' && t.questionCount === 1));

  const tagDrill = buildTagDeck([customMathDeck], 'c-r');
  assert.equal(tagDrill.questions.length, 1);

  // mergeBuiltInDecks preserves user-edited tags & lastStudiedAt on built-in decks
  const editedBuiltIn: Deck = {
    ...BUILT_IN_MI4090_DECKS[0],
    tags: ['MI4090', 'Cần ôn kỹ'],
    lastStudiedAt: 999999,
    bestScore: 9.2,
  };
  const merged = mergeBuiltInDecks([editedBuiltIn], [BUILT_IN_MI4090_DECKS[0]]);
  assert.deepEqual(merged[0].tags, ['MI4090', 'Cần ôn kỹ']);
  assert.equal(merged[0].lastStudiedAt, 999999);
  assert.equal(merged[0].bestScore, 9.2);
});

test('BUILT_IN_TTHCM_DECKS integrity: 7 decks (5 Quiz Online + 2 CK 2026.1), 181 total Qs (144 single + 37 multiple)', () => {
  assert.equal(BUILT_IN_TTHCM_DECKS.length, 7);
  const totalQs = BUILT_IN_TTHCM_DECKS.reduce((s, d) => s + d.questions.length, 0);
  const multiQs = BUILT_IN_TTHCM_DECKS.reduce(
    (s, d) => s + d.questions.filter((q) => q.type === 'multiple').length,
    0,
  );
  assert.equal(totalQs, 181);
  assert.equal(multiQs, 37);
  for (const deck of BUILT_IN_TTHCM_DECKS) {
    assert.equal(deck.subjectId, 'tthcm');
    assert.equal(deck.builtIn, true);
    for (const q of deck.questions) {
      assert.ok(q.question.length > 0);
      assert.ok(q.options.length >= 2);
      assert.ok(q.correct.length >= 1);
      assert.ok(q.correct.every((c) => c >= 0 && c < q.options.length));
    }
  }
  const chapters = collectTopicsFromDecks(BUILT_IN_TTHCM_DECKS);
  assert.equal(chapters.length, 10);
});
