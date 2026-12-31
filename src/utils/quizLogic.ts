import type {
  CategoryScoreBreakdown,
  Deck,
  MistakeRecord,
  Question,
  QuestionPart,
  QuestionScoreDetail,
  QuizMode,
  QuizResultSummary,
  QuizSession,
  ScoringPolicy,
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
  return (
    (str || 'de-thi')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'de-thi'
  );
}

function resolveOptionTextsAndKeyMap(rawOptions: unknown[]): {
  texts: string[];
  keyMap: Map<string, number>;
} {
  const texts: string[] = [];
  const keyMap = new Map<string, number>();

  rawOptions.forEach((opt, idx) => {
    if (opt && typeof opt === 'object' && !Array.isArray(opt)) {
      const rec = opt as Record<string, unknown>;
      const text = typeof rec.text === 'string' ? rec.text.trim() : '';
      const key =
        typeof rec.key === 'string' && rec.key.trim()
          ? rec.key.trim().toUpperCase()
          : getOptionLabel(idx);
      texts.push(text);
      keyMap.set(key, idx);
    } else {
      texts.push(String(opt).trim());
      keyMap.set(getOptionLabel(idx), idx);
    }
  });

  return { texts, keyMap };
}

function resolveCorrectIndices(
  q: Record<string, unknown>,
  optionCount: number,
  keyMap: Map<string, number>,
): number[] {
  const rawList = Array.isArray(q.correct)
    ? q.correct
    : Array.isArray(q.correctAnswers)
      ? q.correctAnswers
      : q.correct !== undefined
        ? [q.correct]
        : q.correctAnswers !== undefined
          ? [q.correctAnswers]
          : [];

  return rawList
    .map((val) => {
      if (typeof val === 'number') return val;
      if (typeof val === 'string') {
        const trimmed = val.trim().toUpperCase();
        if (keyMap.has(trimmed)) return keyMap.get(trimmed)!;
        const letterIdx = OPTION_LETTERS.indexOf(trimmed);
        if (trimmed.length === 1 && letterIdx >= 0) return letterIdx;
        return Number(trimmed);
      }
      return Number(val);
    })
    .filter((n) => Number.isInteger(n) && n >= 0 && n < optionCount);
}

export function validateAndNormalizeDeck(raw: unknown): Deck {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Dữ liệu JSON phải là một đối tượng (Object).');
  }

  const record = raw as Record<string, unknown>;
  if (!Array.isArray(record.questions) || record.questions.length === 0) {
    throw new Error("Thiếu mảng 'questions' hoặc bộ đề không có câu hỏi nào.");
  }

  const examId =
    typeof record.examId === 'string' && record.examId.trim()
      ? record.examId.trim()
      : undefined;

  const normalizedQuestions: Question[] = record.questions.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new Error(`Câu số ${idx + 1} không đúng định dạng đối tượng.`);
    }

    const q = item as Record<string, unknown>;
    const rawPrompt =
      typeof q.question === 'string'
        ? q.question
        : typeof q.prompt === 'string'
          ? q.prompt
          : '';
    const questionText = rawPrompt.trim();

    if (!questionText || !Array.isArray(q.options) || q.options.length < 2) {
      throw new Error(
        `Câu số ${idx + 1} thiếu nội dung câu hỏi hoặc có ít hơn 2 đáp án.`,
      );
    }

    const { texts: options, keyMap } = resolveOptionTextsAndKeyMap(q.options);
    if (options.some((o) => o.length === 0)) {
      throw new Error(`Câu số ${idx + 1} chứa đáp án rỗng.`);
    }

    const correctArr = resolveCorrectIndices(q, options.length, keyMap);
    if (correctArr.length === 0) {
      throw new Error(
        `Câu số ${idx + 1} có chỉ số đáp án đúng (correct) không hợp lệ.`,
      );
    }

    const uniqueCorrect = [...new Set(correctArr)].sort((a, b) => a - b);
    const part: QuestionPart | undefined =
      q.part === 1 || q.part === 2 ? q.part : undefined;
    const isMultiple =
      q.type === 'multiple' || part === 2 || uniqueCorrect.length > 1;

    const shortExplanation =
      typeof q.shortExplanation === 'string' && q.shortExplanation.trim()
        ? q.shortExplanation.trim()
        : undefined;
    const detailedExplanation =
      typeof q.detailedExplanation === 'string' && q.detailedExplanation.trim()
        ? q.detailedExplanation.trim()
        : undefined;
    const legacyExplanation =
      typeof q.explanation === 'string' && q.explanation.trim()
        ? q.explanation.trim()
        : '';

    const normalized: Question = {
      question: questionText,
      type: isMultiple ? 'multiple' : 'single',
      options,
      correct: uniqueCorrect,
      explanation: legacyExplanation || detailedExplanation || shortExplanation || '',
    };

    if (typeof q.id === 'string' && q.id.trim()) normalized.id = q.id.trim();
    if (typeof q.number === 'number' && Number.isFinite(q.number)) {
      normalized.number = q.number;
    }
    if (typeof q.examId === 'string' && q.examId.trim()) {
      normalized.examId = q.examId.trim();
    } else if (examId) {
      normalized.examId = examId;
    }
    if (part) normalized.part = part;
    if (typeof q.category === 'string' && q.category.trim()) {
      normalized.category = q.category.trim();
    }
    if (Array.isArray(q.tags)) {
      const tags = q.tags
        .map((t) => String(t).trim())
        .filter((t) => t.length > 0);
      if (tags.length > 0) normalized.tags = tags;
    }
    if (typeof q.sourceFile === 'string' && q.sourceFile.trim()) {
      normalized.sourceFile = q.sourceFile.trim();
    }
    if (typeof q.title === 'string' && q.title.trim()) {
      normalized.title = q.title.trim();
    }
    if (typeof q.code === 'string' && q.code.trim()) {
      normalized.code = q.code.trimEnd();
    }
    if (typeof q.hint === 'string' && q.hint.trim()) {
      normalized.hint = q.hint.trim();
    }
    if (shortExplanation) normalized.shortExplanation = shortExplanation;
    if (detailedExplanation) normalized.detailedExplanation = detailedExplanation;

    return normalized;
  });

  const bestScore =
    typeof record.bestScore === 'number' && !Number.isNaN(record.bestScore)
      ? record.bestScore
      : null;

  const subtitle =
    typeof record.subtitle === 'string' && record.subtitle.trim()
      ? record.subtitle.trim()
      : undefined;
  const focus =
    typeof record.focus === 'string' && record.focus.trim()
      ? record.focus.trim()
      : undefined;
  const durationMinutes =
    typeof record.durationMinutes === 'number' && record.durationMinutes > 0
      ? Math.round(record.durationMinutes)
      : undefined;

  const deck: Deck = {
    id:
      typeof record.id === 'string' && record.id.trim()
        ? record.id.trim()
        : examId
          ? `mi4090_${examId}_${Date.now().toString(36)}`
          : `deck_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title:
      typeof record.title === 'string' && record.title.trim()
        ? record.title.trim()
        : 'Bộ đề không tên',
    subject:
      typeof record.subject === 'string' && record.subject.trim()
        ? record.subject.trim()
        : examId
          ? 'MI4090 — Lập trình hướng đối tượng'
          : 'Tổng hợp',
    description:
      typeof record.description === 'string' && record.description.trim()
        ? record.description.trim()
        : subtitle || focus || `${normalizedQuestions.length} câu hỏi`,
    createdAt:
      typeof record.createdAt === 'number' ? record.createdAt : Date.now(),
    bestScore,
    questions: normalizedQuestions,
  };

  if (examId) deck.examId = examId;
  if (typeof record.subjectId === 'string' && record.subjectId.trim()) {
    deck.subjectId = record.subjectId.trim();
  }
  if (Array.isArray(record.tags)) {
    const cleanTags = normalizeTags(record.tags.map((t) => String(t)));
    if (cleanTags.length > 0) deck.tags = cleanTags;
  }
  if (typeof record.lastStudiedAt === 'number' && Number.isFinite(record.lastStudiedAt)) {
    deck.lastStudiedAt = record.lastStudiedAt;
  }
  if (subtitle) deck.subtitle = subtitle;
  if (focus) deck.focus = focus;
  if (durationMinutes) deck.durationMinutes = durationMinutes;
  if (record.builtIn === true) deck.builtIn = true;
  if (typeof record.builtInVersion === 'number') {
    deck.builtInVersion = record.builtInVersion;
  }

  return deck;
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
    const message =
      err instanceof Error ? err.message : 'Cú pháp JSON không hợp lệ.';
    throw new Error(`Lỗi cú pháp JSON: ${message}`);
  }
  return validateAndNormalizeDeck(parsed);
}

/**
 * Supports:
 * - Single Deck object
 * - Array of Deck objects
 * - MI4090 bundle `{ "exams": [ ... ] }`
 */
export function parseBackupJson(rawText: string): Deck[] {
  const cleaned = stripCodeFences(rawText);
  if (!cleaned) {
    throw new Error('File sao lưu rỗng.');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Cú pháp JSON không hợp lệ.';
    throw new Error(`Lỗi cú pháp JSON: ${message}`);
  }

  let items: unknown[];
  if (Array.isArray(parsed)) {
    items = parsed;
  } else if (
    parsed &&
    typeof parsed === 'object' &&
    Array.isArray((parsed as Record<string, unknown>).exams)
  ) {
    items = (parsed as { exams: unknown[] }).exams;
  } else {
    items = [parsed];
  }

  if (items.length === 0) {
    throw new Error('File sao lưu không chứa bộ đề nào.');
  }
  return items.map((item) => validateAndNormalizeDeck(item));
}

export function getStableQuestionId(
  deckId: string,
  q: Question,
  index: number,
): string {
  if (q.id && q.id.trim()) return q.id.trim();
  if (q.examId && typeof q.number === 'number') {
    return `${q.examId}-Q${q.number}`;
  }
  return `${deckId}::${index}::${q.question.slice(0, 32)}`;
}

export interface CreateSessionOptions {
  mode: QuizMode;
  scoringPolicy?: ScoringPolicy;
  shuffleQ: boolean;
  shuffleA: boolean;
  isRetryWrong?: boolean;
  isVirtualDrill?: boolean;
  durationMinutes?: number | null;
  subjectId?: string;
  enableHarmonicCalc?: boolean;
}

export function createQuizSession(
  deck: Pick<Deck, 'id' | 'title' | 'durationMinutes' | 'subjectId'>,
  rawQuestions: readonly Question[],
  options: CreateSessionOptions,
  rng: () => number = Math.random,
): QuizSession {
  const {
    mode,
    scoringPolicy = 'strict',
    shuffleQ,
    shuffleA,
    isRetryWrong = false,
    isVirtualDrill = false,
    durationMinutes,
    subjectId,
    enableHarmonicCalc = false,
  } = options;

  let qList: SessionQuestion[] = rawQuestions.map((q, idx) => {
    let opts = q.options.map((text, optIdx) => ({
      text,
      isCorrect: q.correct.includes(optIdx),
    }));
    if (shuffleA) {
      opts = shuffleArray(opts, rng);
    }
    const isMultiple = q.type === 'multiple' || q.part === 2 || q.correct.length > 1;
    const part: QuestionPart = q.part ?? (isMultiple ? 2 : 1);
    const shortExp = (q.shortExplanation ?? '').trim();
    const detailedExp = (q.detailedExplanation ?? q.explanation ?? '').trim();

    return {
      rawRef: q,
      id: getStableQuestionId(deck.id, q, idx),
      number: q.number,
      part,
      category: q.category,
      tags: q.tags ?? [],
      sourceFile: q.sourceFile,
      title: q.title,
      question: q.question,
      code: q.code,
      isMultiple,
      options: opts,
      hint: (q.hint ?? '').trim(),
      shortExplanation: shortExp,
      detailedExplanation: detailedExp,
      explanation: detailedExp || shortExp,
      selected: [],
      checked: false,
      hintRevealed: false,
      userShortExplanation: '',
      flagged: false,
    };
  });

  if (shuffleQ) {
    qList = shuffleArray(qList, rng);
  }

  const resolvedDurationMin =
    durationMinutes !== undefined
      ? durationMinutes
      : mode === 'exam'
        ? (deck.durationMinutes ?? 50)
        : null;

  const timeLimitSeconds =
    mode === 'exam' && resolvedDurationMin && resolvedDurationMin > 0
      ? Math.round(resolvedDurationMin * 60)
      : null;

  return {
    deckId: deck.id,
    deckTitle: isRetryWrong ? `${deck.title} (Ôn câu sai)` : deck.title,
    subjectId: subjectId ?? deck.subjectId,
    enableHarmonicCalc,
    mode,
    scoringPolicy,
    shuffleQ,
    shuffleA,
    isRetryWrong,
    isVirtualDrill,
    timeLimitSeconds,
    startedAt: Date.now(),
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

/**
 * Scores a single question in 0..1 range:
 * - Single-choice (Part I): 1 if exact match, else 0.
 * - Multi-select (Part II):
 *   - 'strict': 1 if exact set match, else 0 (HUST MI4090 exam standard).
 *   - 'partial': max(0, (correctSelected - wrongSelected) / totalCorrect).
 */
export function scoreQuestion(
  question: SessionQuestion,
  policy: ScoringPolicy = 'strict',
): QuestionScoreDetail {
  if (question.selected.length === 0) {
    return { score: 0, status: 'unanswered' };
  }

  if (isQuestionCorrect(question)) {
    return { score: 1, status: 'correct' };
  }

  if (!question.isMultiple || policy === 'strict') {
    return { score: 0, status: 'wrong' };
  }

  const totalCorrect = question.options.filter((o) => o.isCorrect).length;
  if (totalCorrect === 0) {
    return { score: 0, status: 'wrong' };
  }

  let hits = 0;
  let wrongSelected = 0;
  for (const idx of question.selected) {
    if (question.options[idx]?.isCorrect) {
      hits++;
    } else {
      wrongSelected++;
    }
  }

  const ratio = Math.max(0, (hits - wrongSelected) / totalCorrect);
  if (ratio <= 0) {
    return { score: 0, status: 'wrong' };
  }
  if (ratio >= 1) {
    return { score: 1, status: 'correct' };
  }
  return { score: ratio, status: 'partial' };
}

export function evaluateSession(
  session: QuizSession,
  nowMs: number = Date.now(),
): QuizResultSummary {
  const total = session.questions.length;
  const elapsedSeconds = Math.max(
    0,
    Math.round((nowMs - (session.startedAt || nowMs)) / 1000),
  );

  if (total === 0) {
    return {
      correctCount: 0,
      partialCount: 0,
      wrongCount: 0,
      total: 0,
      earnedPoints: 0,
      percentage: 0,
      score10: 0,
      score10Formatted: '0.0',
      score10Exact: 0,
      elapsedSeconds,
      byPart: {
        part1: { correct: 0, total: 0, earned: 0 },
        part2: { correct: 0, partial: 0, total: 0, earned: 0 },
      },
      byCategory: [],
    };
  }

  let correctCount = 0;
  let partialCount = 0;
  let earnedPoints = 0;
  const byPart = {
    part1: { correct: 0, total: 0, earned: 0 },
    part2: { correct: 0, partial: 0, total: 0, earned: 0 },
  };
  const catMap = new Map<string, CategoryScoreBreakdown>();

  for (const q of session.questions) {
    const detail = scoreQuestion(q, session.scoringPolicy);
    earnedPoints += detail.score;

    if (detail.status === 'correct') {
      correctCount++;
    } else if (detail.status === 'partial') {
      partialCount++;
    }

    if (q.part === 2) {
      byPart.part2.total++;
      byPart.part2.earned += detail.score;
      if (detail.status === 'correct') byPart.part2.correct++;
      if (detail.status === 'partial') byPart.part2.partial++;
    } else {
      byPart.part1.total++;
      byPart.part1.earned += detail.score;
      if (detail.status === 'correct') byPart.part1.correct++;
    }

    const catKey = q.category || 'Tổng hợp';
    const existing = catMap.get(catKey) ?? {
      category: catKey,
      correct: 0,
      partial: 0,
      total: 0,
      earned: 0,
    };
    existing.total++;
    existing.earned += detail.score;
    if (detail.status === 'correct') existing.correct++;
    if (detail.status === 'partial') existing.partial++;
    catMap.set(catKey, existing);
  }

  const wrongCount = total - correctCount - partialCount;
  const percentage = Math.round((earnedPoints / total) * 100);
  const score10Exact = Math.round((earnedPoints / total) * 1000) / 100;
  const score10Formatted = ((earnedPoints / total) * 10).toFixed(1);
  const score10 = parseFloat(score10Formatted);

  const byCategory = [...catMap.values()].sort(
    (a, b) => a.earned / a.total - b.earned / b.total,
  );

  return {
    correctCount,
    partialCount,
    wrongCount,
    total,
    earnedPoints,
    percentage,
    score10,
    score10Formatted,
    score10Exact,
    elapsedSeconds,
    byPart,
    byCategory,
  };
}

export function getWrongRawQuestions(session: QuizSession): Question[] {
  return session.questions
    .filter((q) => !isQuestionCorrect(q))
    .map((q) => q.rawRef);
}

export function normalizeTags(rawTags: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of rawTags) {
    const clean = raw.trim().replace(/^#+/, '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
  }
  return result;
}

export function filterDecks(
  decks: readonly Deck[],
  keyword: string,
  tagFilter: string = '',
): Deck[] {
  const normalized = keyword.trim().toLowerCase();
  const normTag = tagFilter.trim().toLowerCase();

  return decks.filter((d) => {
    if (normTag) {
      const deckHasTag = (d.tags ?? []).some((t) => t.toLowerCase() === normTag);
      const qHasTag = d.questions.some((q) =>
        (q.tags ?? []).some((t) => t.toLowerCase() === normTag),
      );
      if (!deckHasTag && !qHasTag) return false;
    }

    if (!normalized) return true;
    return (
      d.title.toLowerCase().includes(normalized) ||
      d.subject.toLowerCase().includes(normalized) ||
      d.description.toLowerCase().includes(normalized) ||
      (d.focus?.toLowerCase().includes(normalized) ?? false) ||
      (d.tags ?? []).some((t) => t.toLowerCase().includes(normalized)) ||
      d.questions.some((q) =>
        (q.tags ?? []).some((t) => t.toLowerCase().includes(normalized)),
      )
    );
  });
}

/**
 * MI4090 Final Score: Harmonic mean of DTN (individual exam) and DNhom (group project).
 * ĐCK = (2 * DTN * DNhom) / (DTN + DNhom)
 */
export function calculateHarmonicFinal(dtn: number, dnhom: number): number {
  const safeDtn = Math.max(0, Math.min(10, Number.isFinite(dtn) ? dtn : 0));
  const safeDnhom = Math.max(
    0,
    Math.min(10, Number.isFinite(dnhom) ? dnhom : 0),
  );
  if (safeDtn + safeDnhom <= 0) return 0;
  return (2 * safeDtn * safeDnhom) / (safeDtn + safeDnhom);
}

/**
 * Inverse solver: minimum DTN required to achieve `targetFinal` given `dnhom`.
 * Returns null if mathematically unreachable (<=0 or >10).
 */
export function calculateRequiredDtn(
  targetFinal: number,
  dnhom: number,
): number | null {
  if (dnhom <= 0 || targetFinal <= 0) return null;
  const denom = 2 * dnhom - targetFinal;
  if (denom <= 0) return null;
  const needed = (targetFinal * dnhom) / denom;
  if (!Number.isFinite(needed) || needed > 10) return null;
  return Math.max(0, Math.round(needed * 100) / 100);
}

export interface HustGradeInfo {
  letter: string;
  gpa4: number;
  failedByDiemLiet: boolean;
}

export function getHustLetterGrade(
  finalScore: number,
  dtn?: number,
): HustGradeInfo {
  const failedByDiemLiet = typeof dtn === 'number' && dtn < 3.0;
  if (failedByDiemLiet || finalScore < 4.0) {
    return { letter: 'F', gpa4: 0.0, failedByDiemLiet };
  }
  if (finalScore >= 9.5) return { letter: 'A+', gpa4: 4.0, failedByDiemLiet: false };
  if (finalScore >= 8.5) return { letter: 'A', gpa4: 4.0, failedByDiemLiet: false };
  if (finalScore >= 8.0) return { letter: 'B+', gpa4: 3.5, failedByDiemLiet: false };
  if (finalScore >= 7.0) return { letter: 'B', gpa4: 3.0, failedByDiemLiet: false };
  if (finalScore >= 6.5) return { letter: 'C+', gpa4: 2.5, failedByDiemLiet: false };
  if (finalScore >= 5.5) return { letter: 'C', gpa4: 2.0, failedByDiemLiet: false };
  if (finalScore >= 5.0) return { letter: 'D+', gpa4: 1.5, failedByDiemLiet: false };
  return { letter: 'D', gpa4: 1.0, failedByDiemLiet: false };
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Merges built-in MI4090 decks into stored decks safely:
 * - Preserves existing `bestScore` on matching built-in decks.
 * - Updates built-in decks when `builtInVersion` increases (or questions change).
 * - Never deletes user-imported custom decks.
 */
export function mergeBuiltInDecks(
  storedDecks: readonly Deck[],
  builtInDecks: readonly Deck[],
): Deck[] {
  const storedById = new Map<string, Deck>();
  for (const d of storedDecks) {
    storedById.set(d.id, d);
  }

  const builtInIds = new Set(builtInDecks.map((d) => d.id));
  const mergedBuiltIns: Deck[] = builtInDecks.map((fresh) => {
    const existing = storedById.get(fresh.id);
    if (!existing) return fresh;
    // Preserve user-edited question tags keyed by question id when built-in version upgrades
    const existingQTags = new Map<string, string[]>();
    existing.questions.forEach((q, idx) => {
      if (q.tags && q.tags.length > 0) {
        existingQTags.set(getStableQuestionId(existing.id, q, idx), q.tags);
      }
    });
    const questions =
      existing.builtInVersion === fresh.builtInVersion
        ? existing.questions
        : fresh.questions.map((q, idx) => {
            const qid = getStableQuestionId(fresh.id, q, idx);
            const savedTags = existingQTags.get(qid);
            return savedTags ? { ...q, tags: savedTags } : q;
          });
    return {
      ...fresh,
      title: existing.title || fresh.title,
      description: existing.description || fresh.description,
      subjectId: existing.subjectId ?? fresh.subjectId,
      subject: existing.subject || fresh.subject,
      tags: existing.tags ?? fresh.tags,
      durationMinutes: existing.durationMinutes ?? fresh.durationMinutes,
      bestScore: existing.bestScore,
      lastStudiedAt: existing.lastStudiedAt,
      questions,
    };
  });

  // Drop obsolete built-in decks (e.g., old preview deck once real pack lands) while keeping all user decks
  const customDecks = storedDecks.filter(
    (d) => !d.builtIn && !builtInIds.has(d.id),
  );

  return [...mergedBuiltIns, ...customDecks];
}

export function updateMistakeBank(
  current: Record<string, MistakeRecord>,
  session: QuizSession,
  nowMs: number = Date.now(),
): Record<string, MistakeRecord> {
  const next: Record<string, MistakeRecord> = { ...current };

  for (const q of session.questions) {
    const fullyCorrect = isQuestionCorrect(q);
    const existing = next[q.id];

    if (fullyCorrect) {
      if (existing && !existing.mastered) {
        next[q.id] = { ...existing, mastered: true };
      }
    } else if (q.selected.length > 0 || session.mode === 'exam') {
      next[q.id] = {
        questionId: q.id,
        deckId: session.deckId,
        category: q.category,
        wrongCount: (existing?.wrongCount ?? 0) + 1,
        lastWrongAt: nowMs,
        mastered: false,
      };
    }
  }

  return next;
}

export interface TopicSummary {
  category: string;
  count: number;
  part1Count: number;
  part2Count: number;
}

export function collectTopicsFromDecks(decks: readonly Deck[]): TopicSummary[] {
  const map = new Map<string, TopicSummary>();
  for (const deck of decks) {
    for (const q of deck.questions) {
      if (!q.category) continue;
      const entry = map.get(q.category) ?? {
        category: q.category,
        count: 0,
        part1Count: 0,
        part2Count: 0,
      };
      entry.count++;
      const isPart2 = q.part === 2 || q.type === 'multiple' || q.correct.length > 1;
      if (isPart2) entry.part2Count++;
      else entry.part1Count++;
      map.set(q.category, entry);
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}

export function buildTopicDeck(
  decks: readonly Deck[],
  category: string,
): Deck {
  const seen = new Set<string>();
  const questions: Question[] = [];

  for (const deck of decks) {
    deck.questions.forEach((q, idx) => {
      if (q.category !== category) return;
      const qid = getStableQuestionId(deck.id, q, idx);
      if (seen.has(qid)) return;
      seen.add(qid);
      questions.push(q);
    });
  }

  return {
    id: `virtual_topic_${slugify(category)}`,
    title: `Luyện chủ đề: ${category}`,
    subject: 'MI4090 — Luyện theo chủ đề',
    description: `${questions.length} câu hỏi thuộc chủ đề ${category} tổng hợp từ kho MI4090.`,
    durationMinutes: Math.max(15, Math.round(questions.length * 2)),
    createdAt: Date.now(),
    bestScore: null,
    questions,
  };
}

export interface TagSummary {
  tag: string;
  deckCount: number;
  questionCount: number;
}

export function collectTagsFromDecks(decks: readonly Deck[]): TagSummary[] {
  const map = new Map<
    string,
    { display: string; deckIds: Set<string>; questionIds: Set<string> }
  >();

  const touch = (rawTag: string) => {
    const clean = rawTag.trim();
    if (!clean) return null;
    const key = clean.toLowerCase();
    let entry = map.get(key);
    if (!entry) {
      entry = { display: clean, deckIds: new Set(), questionIds: new Set() };
      map.set(key, entry);
    }
    return entry;
  };

  for (const deck of decks) {
    for (const tag of deck.tags ?? []) {
      const entry = touch(tag);
      if (!entry) continue;
      entry.deckIds.add(deck.id);
      deck.questions.forEach((q, idx) => {
        entry.questionIds.add(getStableQuestionId(deck.id, q, idx));
      });
    }
    deck.questions.forEach((q, idx) => {
      const qid = getStableQuestionId(deck.id, q, idx);
      for (const tag of q.tags ?? []) {
        const entry = touch(tag);
        if (!entry) continue;
        entry.deckIds.add(deck.id);
        entry.questionIds.add(qid);
      }
    });
  }

  return [...map.values()]
    .map((e) => ({
      tag: e.display,
      deckCount: e.deckIds.size,
      questionCount: e.questionIds.size,
    }))
    .sort((a, b) => b.questionCount - a.questionCount || a.tag.localeCompare(b.tag));
}

export function buildTagDeck(decks: readonly Deck[], tag: string): Deck {
  const norm = tag.trim().toLowerCase();
  const seen = new Set<string>();
  const questions: Question[] = [];

  for (const deck of decks) {
    const deckMatches = (deck.tags ?? []).some((t) => t.toLowerCase() === norm);
    deck.questions.forEach((q, idx) => {
      const qMatches = (q.tags ?? []).some((t) => t.toLowerCase() === norm);
      if (!deckMatches && !qMatches) return;
      const qid = getStableQuestionId(deck.id, q, idx);
      if (seen.has(qid)) return;
      seen.add(qid);
      questions.push(q);
    });
  }

  return {
    id: `virtual_tag_${slugify(tag)}`,
    title: `Luyện theo Tag: #${tag}`,
    subject: `Tag #${tag}`,
    description: `${questions.length} câu hỏi mang thẻ #${tag}.`,
    durationMinutes: Math.max(15, Math.round(questions.length * 1.8)),
    createdAt: Date.now(),
    bestScore: null,
    questions,
  };
}

export function buildPart2Deck(decks: readonly Deck[]): Deck {
  const seen = new Set<string>();
  const questions: Question[] = [];

  for (const deck of decks) {
    deck.questions.forEach((q, idx) => {
      const isPart2 =
        q.part === 2 || q.type === 'multiple' || q.correct.length > 1;
      if (!isPart2) return;
      const qid = getStableQuestionId(deck.id, q, idx);
      if (seen.has(qid)) return;
      seen.add(qid);
      questions.push(q);
    });
  }

  return {
    id: 'virtual_part2_multi',
    title: 'Đấu trường Phần II — Câu chọn nhiều đáp án',
    subject: 'Nhiều đáp án (A–F)',
    description: `Tổng hợp ${questions.length} câu chọn nhiều đáp án từ các bộ đề hiện tại.`,
    durationMinutes: Math.max(20, Math.round(questions.length * 2)),
    createdAt: Date.now(),
    bestScore: null,
    questions,
  };
}

export function buildDesignUmlDeck(decks: readonly Deck[]): Deck {
  const seen = new Set<string>();
  const questions: Question[] = [];

  for (const deck of decks) {
    if (!deck.builtIn && !deck.examId) continue;
    deck.questions.forEach((q, idx) => {
      const isDesign =
        q.category === 'Thiết kế OOP, SOLID & UML' ||
        (q.tags ?? []).some((t) =>
          /uml|solid|checklist|design|architecture|dip|diagram/i.test(t),
        );
      if (!isDesign) return;
      const qid = getStableQuestionId(deck.id, q, idx);
      if (seen.has(qid)) return;
      seen.add(qid);
      questions.push(q);
    });
  }

  return {
    id: 'virtual_mi4090_design_uml',
    title: 'Thiết kế & Phân tích UML (Ôn thi 31/12)',
    subject: 'MI4090 — Thiết kế OOP, SOLID & UML',
    description: `Tổng hợp ${questions.length} câu Phân tích & Thiết kế OOP, SOLID, biểu đồ UML (Class/Sequence/State/Package) và Checklist đồ án EscapeRoom.`,
    durationMinutes: Math.max(25, Math.round(questions.length * 1.5)),
    createdAt: Date.now(),
    bestScore: null,
    questions,
  };
}

export function buildMistakeBankDeck(
  decks: readonly Deck[],
  mistakes: Record<string, MistakeRecord>,
  includeMastered: boolean = false,
): Deck {
  const targetIds = new Set(
    Object.values(mistakes)
      .filter((m) => includeMastered || !m.mastered)
      .map((m) => m.questionId),
  );

  const found: Question[] = [];
  const seen = new Set<string>();

  for (const deck of decks) {
    deck.questions.forEach((q, idx) => {
      const qid = getStableQuestionId(deck.id, q, idx);
      if (!targetIds.has(qid) || seen.has(qid)) return;
      seen.add(qid);
      found.push(q);
    });
  }

  return {
    id: 'virtual_mistake_bank',
    title: 'Sổ câu sai (Mistake Bank)',
    subject: 'Ôn tập chuyên sâu câu từng làm sai',
    description: `${found.length} câu hỏi cần chinh phục lại để xóa sổ sai sót trước giờ thi.`,
    durationMinutes: Math.max(15, Math.round(found.length * 2)),
    createdAt: Date.now(),
    bestScore: null,
    questions: found,
  };
}

const THEORY_EXAM_IDS = new Set(['de-13', 'de-14', 'de-15', 'de-16']);

export function isTheoryDeck(deck: Pick<Deck, 'examId'>): boolean {
  return Boolean(deck.examId && THEORY_EXAM_IDS.has(deck.examId.toLowerCase()));
}

function collectTheoryQuestions(
  decks: readonly Deck[],
  partFilter?: QuestionPart,
): Question[] {
  const seen = new Set<string>();
  const questions: Question[] = [];

  for (const deck of decks) {
    if (!isTheoryDeck(deck)) continue;
    deck.questions.forEach((q, idx) => {
      const isPart2 =
        q.part === 2 || q.type === 'multiple' || q.correct.length > 1;
      const resolvedPart: QuestionPart = isPart2 ? 2 : 1;
      if (partFilter !== undefined && resolvedPart !== partFilter) return;
      const qid = getStableQuestionId(deck.id, q, idx);
      if (seen.has(qid)) return;
      seen.add(qid);
      questions.push(q);
    });
  }

  return questions;
}

export function buildTheoryAllDeck(decks: readonly Deck[]): Deck {
  const questions = collectTheoryQuestions(decks);
  const part2Count = questions.filter(
    (q) => q.part === 2 || q.type === 'multiple' || q.correct.length > 1,
  ).length;
  const part1Count = questions.length - part2Count;

  return {
    id: 'virtual_mi4090_theory_all',
    title: `Ôn trọn ${questions.length} câu Lý thuyết MI4090 (4 Đề)`,
    subject: 'MI4090 — Ôn Lý thuyết Chuyên sâu',
    description: `Tổng hợp trọn bộ ${questions.length} câu Lý thuyết (${part1Count} Phần I A–D + ${part2Count} Phần II A–F) từ 4 đề Lý thuyết 01–04.`,
    durationMinutes: Math.max(30, Math.round(questions.length * 1.6)),
    createdAt: Date.now(),
    bestScore: null,
    questions,
  };
}

export function buildTheoryMultiDeck(decks: readonly Deck[]): Deck {
  const questions = collectTheoryQuestions(decks, 2);

  return {
    id: 'virtual_mi4090_theory_multi',
    title: `Lý thuyết MI4090 — ${questions.length} câu Nhiều đáp án (A–F)`,
    subject: 'MI4090 — Lý thuyết Phần II (A–F)',
    description: `Tổng hợp ${questions.length} câu Lý thuyết chọn nhiều đáp án (6 phương án A–F, chọn 3–4 ý đúng) từ 4 đề Lý thuyết 01–04.`,
    durationMinutes: Math.max(20, Math.round(questions.length * 2)),
    createdAt: Date.now(),
    bestScore: null,
    questions,
  };
}

export function buildTheorySingleDeck(decks: readonly Deck[]): Deck {
  const questions = collectTheoryQuestions(decks, 1);

  return {
    id: 'virtual_mi4090_theory_single',
    title: `Lý thuyết MI4090 — ${questions.length} câu Trắc nghiệm (A–D)`,
    subject: 'MI4090 — Lý thuyết Phần I (A–D)',
    description: `Tổng hợp ${questions.length} câu Lý thuyết trắc nghiệm 1 đáp án (A–D) từ 4 đề Lý thuyết 01–04.`,
    durationMinutes: Math.max(20, Math.round(questions.length * 1.5)),
    createdAt: Date.now(),
    bestScore: null,
    questions,
  };
}

const SUPERSCRIPT_MAP: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
  n: 'ⁿ',
  i: 'ⁱ',
};

function toUnicodeSuperscript(expr: string): string {
  const chars = [...expr];
  if (chars.length > 0 && chars.every((c) => c in SUPERSCRIPT_MAP)) {
    return chars.map((c) => SUPERSCRIPT_MAP[c]).join('');
  }
  return expr.length > 1 ? `^(${expr})` : `^${expr}`;
}

/**
 * Lightweight converter for short inline LaTeX math expressions (e.g. `\le`, `\sqrt{...}`, `O(N^2)`)
 * into clean Unicode text suitable for inline `<code>` display without raw `$` or LaTeX backslashes.
 */
export function formatInlineMath(raw: string): string {
  let s = raw.trim();

  // Unwrap \text{...}
  s = s.replace(/\\text\{([^{}]*)\}/g, '$1');

  // Replace \frac{num}{den}
  s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, (_, num: string, den: string) => {
    const cleanNum = num.trim();
    const cleanDen = den.trim();
    const wrapNum = /[\s+\-*/·\\]/.test(cleanNum) ? `(${cleanNum})` : cleanNum;
    const wrapDen = /[\s+\-*/·\\]/.test(cleanDen) ? `(${cleanDen})` : cleanDen;
    return `${wrapNum}/${wrapDen}`;
  });

  // Replace \sqrt{...}
  s = s.replace(/\\sqrt\{([^{}]+)\}/g, '√($1)');

  // Common LaTeX operators and symbols -> Unicode (avoid \b before _/^)
  const symbolMap: Array<[RegExp, string]> = [
    [/\\leq(?![A-Za-z])|\\le(?![A-Za-z])/g, '≤'],
    [/\\geq(?![A-Za-z])|\\ge(?![A-Za-z])/g, '≥'],
    [/\\neq(?![A-Za-z])|\\ne(?![A-Za-z])/g, '≠'],
    [/\\approx(?![A-Za-z])/g, '≈'],
    [/\\times(?![A-Za-z])/g, '×'],
    [/\\cdot(?![A-Za-z])/g, '·'],
    [/\\notin(?![A-Za-z])/g, '∉'],
    [/\\in(?![A-Za-z])/g, '∈'],
    [/\\subseteq(?![A-Za-z])/g, '⊆'],
    [/\\subset(?![A-Za-z])/g, '⊂'],
    [/\\Rightarrow(?![A-Za-z])/g, '⇒'],
    [/\\rightarrow(?![A-Za-z])|\\to(?![A-Za-z])/g, '→'],
    [/\\ll(?![A-Za-z])/g, '≪'],
    [/\\gg(?![A-Za-z])/g, '≫'],
    [/\\pm(?![A-Za-z])/g, '±'],
    [/\\infty(?![A-Za-z])/g, '∞'],
    [/\\sum(?![A-Za-z])/g, '∑'],
    [/\\bmod(?![A-Za-z])/g, ' mod '],
    [/\\log(?![A-Za-z])/g, 'log'],
    [/\\,/g, ' '],
    [/\{,\}/g, ','],
  ];

  for (const [pattern, replacement] of symbolMap) {
    s = s.replace(pattern, replacement);
  }

  // Superscripts ^{...} then single-char ^0..9 / ^n / ^i
  s = s.replace(/\^\{([^{}]+)\}/g, (_, inner: string) =>
    toUnicodeSuperscript(inner.trim()),
  );
  s = s.replace(/\^([0-9ni])/g, (_, ch: string) => toUnicodeSuperscript(ch));

  // Subscripts _{...} -> _...
  s = s.replace(/_\{([^{}]+)\}/g, (_, inner: string) => `_${inner.trim()}`);

  return s.replace(/\s{2,}/g, ' ').trim();
}
