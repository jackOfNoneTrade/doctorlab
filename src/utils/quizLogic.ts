import type {
  Deck,
  Question,
  QuizMode,
  QuizResultSummary,
  QuizSession,
  SessionQuestion,
} from '../types/quiz';

export const OPTION_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function getOptionLabel(index: number): string {
  return OPTION_LETTERS[index] ?? String(index + 1);
}

export function stripCodeFences(rawText: string): string {
  return rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

export function shuffleArray<T>(
  arr: readonly T[],
  rng: () => number = Math.random,
): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function slugify(str: string): string {
  return (str || 'de-thi')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'de-thi';
}

export function validateAndNormalizeDeck(raw: unknown): Deck {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Dữ liệu JSON phải là một đối tượng (Object).');
  }

  const record = raw as Record<string, unknown>;
  if (!Array.isArray(record.questions) || record.questions.length === 0) {
    throw new Error("Thiếu mảng 'questions' hoặc bộ đề không có câu hỏi nào.");
  }

  const normalizedQuestions: Question[] = record.questions.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new Error(`Câu số ${idx + 1} không đúng định dạng đối tượng.`);
    }

    const q = item as Record<string, unknown>;
    const questionText = typeof q.question === 'string' ? q.question.trim() : '';
    if (!questionText || !Array.isArray(q.options) || q.options.length < 2) {
      throw new Error(
        `Câu số ${idx + 1} thiếu nội dung câu hỏi hoặc có ít hơn 2 đáp án.`,
      );
    }

    const options = q.options.map((o) => String(o).trim());
    if (options.some((o) => o.length === 0)) {
      throw new Error(`Câu số ${idx + 1} chứa đáp án rỗng.`);
    }

    const rawCorrect = Array.isArray(q.correct) ? q.correct : [q.correct];
    const correctArr = rawCorrect
      .map((val) => (typeof val === 'number' ? val : Number(val)))
      .filter(
        (n) => Number.isInteger(n) && n >= 0 && n < options.length,
      );

    if (correctArr.length === 0) {
      throw new Error(
        `Câu số ${idx + 1} có chỉ số đáp án đúng (correct) không hợp lệ.`,
      );
    }

    const uniqueCorrect = [...new Set(correctArr)].sort((a, b) => a - b);
    const isMultiple = q.type === 'multiple' || uniqueCorrect.length > 1;

    return {
      question: questionText,
      type: isMultiple ? 'multiple' : 'single',
      options,
      correct: uniqueCorrect,
      explanation: q.explanation ? String(q.explanation).trim() : '',
    };
  });

  const bestScore =
    typeof record.bestScore === 'number' && !Number.isNaN(record.bestScore)
      ? record.bestScore
      : null;

  return {
    id: `deck_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title:
      typeof record.title === 'string' && record.title.trim()
        ? record.title.trim()
        : 'Bộ đề không tên',
    subject:
      typeof record.subject === 'string' && record.subject.trim()
        ? record.subject.trim()
        : 'Tổng hợp',
    description:
      typeof record.description === 'string' && record.description.trim()
        ? record.description.trim()
        : `${normalizedQuestions.length} câu hỏi`,
    createdAt:
      typeof record.createdAt === 'number' ? record.createdAt : Date.now(),
    bestScore,
    questions: normalizedQuestions,
  };
}

export function parseDeckJson(rawText: string): Deck {
  const cleaned = stripCodeFences(rawText);
  if (!cleaned) {
    throw new Error('Vui lòng dán nội dung JSON trước khi lưu.');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Cú pháp JSON không hợp lệ.';
    throw new Error(`Lỗi cú pháp JSON: ${message}`);
  }
  return validateAndNormalizeDeck(parsed);
}

export function parseBackupJson(rawText: string): Deck[] {
  const cleaned = stripCodeFences(rawText);
  if (!cleaned) {
    throw new Error('File sao lưu rỗng.');
  }
  const parsed: unknown = JSON.parse(cleaned);
  const items = Array.isArray(parsed) ? parsed : [parsed];
  if (items.length === 0) {
    throw new Error('File sao lưu không chứa bộ đề nào.');
  }
  return items.map((item) => validateAndNormalizeDeck(item));
}

export interface CreateSessionOptions {
  mode: QuizMode;
  shuffleQ: boolean;
  shuffleA: boolean;
  isRetryWrong?: boolean;
}

export function createQuizSession(
  deck: Pick<Deck, 'id' | 'title'>,
  rawQuestions: readonly Question[],
  options: CreateSessionOptions,
  rng: () => number = Math.random,
): QuizSession {
  const { mode, shuffleQ, shuffleA, isRetryWrong = false } = options;

  let qList: SessionQuestion[] = rawQuestions.map((q) => {
    let opts = q.options.map((text, idx) => ({
      text,
      isCorrect: q.correct.includes(idx),
    }));
    if (shuffleA) {
      opts = shuffleArray(opts, rng);
    }
    const isMultiple = q.type === 'multiple' || q.correct.length > 1;
    return {
      rawRef: q,
      question: q.question,
      isMultiple,
      options: opts,
      explanation: q.explanation || '',
      selected: [],
      checked: false,
    };
  });

  if (shuffleQ) {
    qList = shuffleArray(qList, rng);
  }

  return {
    deckId: deck.id,
    deckTitle: isRetryWrong ? `${deck.title} (Ôn câu sai)` : deck.title,
    mode,
    shuffleQ,
    shuffleA,
    isRetryWrong,
    questions: qList,
    currentIndex: 0,
  };
}

export function toggleQuestionSelection(
  question: SessionQuestion,
  optionIndex: number,
  mode: QuizMode,
): SessionQuestion {
  if (mode === 'study' && question.checked) {
    return question;
  }
  if (optionIndex < 0 || optionIndex >= question.options.length) {
    return question;
  }

  let nextSelected: number[];
  if (question.isMultiple) {
    nextSelected = question.selected.includes(optionIndex)
      ? question.selected.filter((i) => i !== optionIndex)
      : [...question.selected, optionIndex];
  } else {
    nextSelected = [optionIndex];
  }

  return {
    ...question,
    selected: nextSelected,
  };
}

export function isQuestionCorrect(question: SessionQuestion): boolean {
  const correctIndices = question.options
    .map((o, idx) => (o.isCorrect ? idx : -1))
    .filter((idx) => idx !== -1);

  if (question.selected.length !== correctIndices.length) {
    return false;
  }
  const sortedSel = [...question.selected].sort((a, b) => a - b);
  return sortedSel.every((val, i) => val === correctIndices[i]);
}

export function evaluateSession(session: QuizSession): QuizResultSummary {
  const total = session.questions.length;
  if (total === 0) {
    return {
      correctCount: 0,
      wrongCount: 0,
      total: 0,
      percentage: 0,
      score10: 0,
      score10Formatted: '0.0',
    };
  }

  let correctCount = 0;
  for (const q of session.questions) {
    if (isQuestionCorrect(q)) {
      correctCount++;
    }
  }

  const wrongCount = total - correctCount;
  const percentage = Math.round((correctCount / total) * 100);
  const score10Formatted = ((correctCount / total) * 10).toFixed(1);
  const score10 = parseFloat(score10Formatted);

  return {
    correctCount,
    wrongCount,
    total,
    percentage,
    score10,
    score10Formatted,
  };
}

export function getWrongRawQuestions(session: QuizSession): Question[] {
  return session.questions
    .filter((q) => !isQuestionCorrect(q))
    .map((q) => q.rawRef);
}

export function filterDecks(decks: readonly Deck[], keyword: string): Deck[] {
  const normalized = keyword.trim().toLowerCase();
  if (!normalized) return [...decks];
  return decks.filter(
    (d) =>
      d.title.toLowerCase().includes(normalized) ||
      d.subject.toLowerCase().includes(normalized) ||
      d.description.toLowerCase().includes(normalized),
  );
}
