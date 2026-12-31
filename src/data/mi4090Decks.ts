import type {
  Deck,
  Mi4090RawBundle,
  Mi4090RawExam,
  Mi4090RawQuestion,
  Question,
} from '../types/quiz';
import rawBundle from './mi4090ExamsBundle.json';

export const MI4090_PACK_VERSION = 4;

const LETTER_TO_INDEX: Record<string, number> = {
  A: 0,
  B: 1,
  C: 2,
  D: 3,
  E: 4,
  F: 5,
  G: 6,
  H: 7,
};

export function convertMi4090Question(raw: Mi4090RawQuestion): Question {
  const options = raw.options.map((o) => o.text.trim());
  const keyToIdx = new Map<string, number>();
  raw.options.forEach((o, idx) => {
    keyToIdx.set(o.key.trim().toUpperCase(), idx);
  });

  const correct = raw.correctAnswers
    .map((ans) => {
      const k = ans.trim().toUpperCase();
      if (keyToIdx.has(k)) return keyToIdx.get(k)!;
      if (k in LETTER_TO_INDEX) return LETTER_TO_INDEX[k];
      return Number(k);
    })
    .filter((n) => Number.isInteger(n) && n >= 0 && n < options.length);

  const uniqueCorrect = [...new Set(correct)].sort((a, b) => a - b);
  const isMultiple =
    raw.type === 'multiple' || raw.part === 2 || uniqueCorrect.length > 1;

  const shortExp = (raw.shortExplanation ?? '').trim();
  const detailedExp = (raw.detailedExplanation ?? '').trim();

  return {
    id: raw.id,
    number: raw.number,
    examId: raw.examId,
    part: raw.part ?? (isMultiple ? 2 : 1),
    category: raw.category,
    tags: raw.tags ?? [],
    sourceFile: raw.sourceFile,
    title: raw.title,
    question: raw.prompt.trim(),
    code: raw.code ? raw.code.trimEnd() : undefined,
    type: isMultiple ? 'multiple' : 'single',
    options,
    correct: uniqueCorrect,
    hint: raw.hint?.trim() || undefined,
    shortExplanation: shortExp || undefined,
    detailedExplanation: detailedExp || undefined,
    explanation: detailedExp || shortExp,
  };
}

export function convertMi4090ExamToDeck(
  exam: Mi4090RawExam,
  version: number = MI4090_PACK_VERSION,
): Deck {
  const questions = exam.questions.map(convertMi4090Question);
  const isTheory = /^de-(13|14|15|16)$/i.test(exam.examId);
  return {
    id: `mi4090_${exam.examId}`,
    examId: exam.examId,
    subjectId: 'mi4090',
    title: exam.title,
    subtitle: exam.subtitle,
    subject: 'MI4090 — Lập trình hướng đối tượng',
    tags: isTheory
      ? ['MI4090', 'Lý thuyết', 'OOP']
      : ['MI4090', 'Thực chiến', 'EscapeRoom'],
    description:
      exam.subtitle ||
      exam.focus ||
      `${questions.length} câu chuẩn MI4090 EscapeRoom`,
    focus: exam.focus,
    durationMinutes: exam.durationMinutes ?? 50,
    createdAt: 1767052800000,
    bestScore: null,
    builtIn: true,
    builtInVersion: version,
    questions,
  };
}

export function convertMi4090BundleToDecks(
  bundle: Mi4090RawBundle,
  version: number = MI4090_PACK_VERSION,
): Deck[] {
  return bundle.exams.map((exam) => convertMi4090ExamToDeck(exam, version));
}

export const BUILT_IN_MI4090_DECKS: Deck[] = convertMi4090BundleToDecks(
  rawBundle as Mi4090RawBundle,
  MI4090_PACK_VERSION,
);
