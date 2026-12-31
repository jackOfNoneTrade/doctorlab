import { BUILT_IN_MI4090_DECKS } from '../data/mi4090Decks';
import { BUILT_IN_TTHCM_DECKS } from '../data/tthcmDecks';
import type { Deck, MistakeRecord, Subject, SubjectAccent } from '../types/quiz';
import { mergeBuiltInDecks, slugify } from './quizLogic';

export const ALL_BUILT_IN_DECKS: Deck[] = [
  ...BUILT_IN_MI4090_DECKS,
  ...BUILT_IN_TTHCM_DECKS,
];

export const STORAGE_KEY = 'quiz_master_decks_v1';
export const SUBJECTS_STORAGE_KEY = 'phdlab_subjects_v1';
export const MISTAKE_BANK_KEY = 'mi4090_mistake_bank_v1';
export const DNHOM_STORAGE_KEY = 'mi4090_dnhom_v1';

export const DEFAULT_SUBJECTS: Subject[] = [
  {
    id: 'mi4090',
    code: 'MI4090',
    name: 'Lập trình Hướng đối tượng (C#)',
    description:
      'Kho ôn thi C#/.NET OOP, kiến trúc 3 tầng EscapeRoom, SOLID, UML, 12 Design Patterns và 400 câu Phần I + II.',
    accent: 'blue',
    tags: ['C#', 'OOP', 'EscapeRoom', 'HUST'],
    examNote: 'Thi 31/12 · 10:15 · Phòng 202 D7',
    enableHarmonicCalc: true,
    createdAt: 1767052800000,
    lastAccessedAt: 1767140000000,
  },
  {
    id: 'tthcm',
    code: 'SSH1151',
    name: 'Tư tưởng Hồ Chí Minh',
    description:
      'Ngân hàng 7 bộ đề (181 câu): 5 Quiz Online (Chương 1–6) + 2 Đề Ôn Thi Cuối Kỳ 2026.1 (Câu 1–11).',
    accent: 'amber',
    tags: ['Lý luận', 'Đại cương'],
    enableHarmonicCalc: false,
    createdAt: 1732800000000,
    lastAccessedAt: 1732800000000,
  },
];

const ACCENT_CYCLE: SubjectAccent[] = [
  'sage',
  'violet',
  'rose',
  'blue',
  'amber',
  'slate',
];

function matchSubjectForDeck(
  deck: Deck,
  subjects: readonly Subject[],
): Subject | undefined {
  if (deck.subjectId) {
    const byId = subjects.find((s) => s.id === deck.subjectId);
    if (byId) return byId;
  }
  if (deck.builtIn || deck.examId) {
    const mi = subjects.find((s) => s.id === 'mi4090');
    if (mi) return mi;
  }
  const label = (deck.subject || '').trim().toLowerCase();
  if (!label) return undefined;
  return subjects.find(
    (s) =>
      s.name.toLowerCase() === label ||
      s.code.toLowerCase() === label ||
      `${s.code} — ${s.name}`.toLowerCase() === label ||
      label.includes(s.code.toLowerCase()) ||
      label.includes(s.name.toLowerCase()),
  );
}

/**
 * Ensures every deck is linked to a valid Subject in `subjects`
 * (creating a subject automatically for imported decks with new subject strings).
 */
export function syncSubjectsAndDecks(
  rawSubjects: readonly Subject[],
  rawDecks: readonly Deck[],
): { subjects: Subject[]; decks: Deck[] } {
  const subjects: Subject[] =
    rawSubjects.length > 0
      ? rawSubjects.map((s) => ({ ...s, tags: s.tags ?? [] }))
      : DEFAULT_SUBJECTS.map((s) => ({ ...s, tags: [...s.tags] }));

  // Ensure default subjects exist if their built-in decks are present
  if (
    rawDecks.some((d) => d.subjectId === 'mi4090' || Boolean(d.examId)) &&
    !subjects.some((s) => s.id === 'mi4090')
  ) {
    subjects.unshift({ ...DEFAULT_SUBJECTS[0] });
  }
  if (
    rawDecks.some((d) => d.subjectId === 'tthcm') &&
    !subjects.some((s) => s.id === 'tthcm')
  ) {
    subjects.push({ ...DEFAULT_SUBJECTS[1] });
  }

  let autoIdx = 0;
  const decks: Deck[] = rawDecks.map((deck) => {
    const matched = matchSubjectForDeck(deck, subjects);
    if (matched) {
      return {
        ...deck,
        subjectId: matched.id,
        tags: deck.tags ?? [],
      };
    }

    const rawName = (deck.subject || 'Tổng hợp').trim();
    const newId = `subj_${slugify(rawName)}`;
    const existingBySlug = subjects.find((s) => s.id === newId);
    if (existingBySlug) {
      return {
        ...deck,
        subjectId: existingBySlug.id,
        tags: deck.tags ?? [],
      };
    }

    const created: Subject = {
      id: newId,
      code: rawName.slice(0, 8).toUpperCase(),
      name: rawName,
      description: `Chủ đề tự động tạo từ bộ đề "${deck.title}".`,
      accent: ACCENT_CYCLE[autoIdx++ % ACCENT_CYCLE.length],
      tags: [],
      createdAt: deck.createdAt || Date.now(),
      lastAccessedAt: deck.lastStudiedAt || deck.createdAt || Date.now(),
    };
    subjects.push(created);
    return {
      ...deck,
      subjectId: created.id,
      tags: deck.tags ?? [],
    };
  });

  return { subjects, decks };
}

export function loadWorkspaceFromStorage(): {
  subjects: Subject[];
  decks: Deck[];
} {
  const decks = loadDecksFromStorage();
  let rawSubjects: Subject[] = [];
  try {
    const raw = localStorage.getItem(SUBJECTS_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        rawSubjects = parsed as Subject[];
      }
    }
  } catch {
    rawSubjects = [];
  }

  const synced = syncSubjectsAndDecks(rawSubjects, decks);
  saveSubjectsToStorage(synced.subjects);
  saveDecksToStorage(synced.decks);
  return synced;
}

export function saveSubjectsToStorage(subjects: readonly Subject[]): void {
  try {
    localStorage.setItem(SUBJECTS_STORAGE_KEY, JSON.stringify(subjects));
  } catch {
    // Ignore storage quota errors
  }
}

function migrateLegacySampleTthcm(decks: readonly Deck[]): Deck[] {
  const legacySample = decks.find((d) => d.id === 'sample_tthcm_quiz1');
  if (!legacySample) return [...decks];
  const hasNewQuiz1 = decks.some((d) => d.id === 'tthcm_quiz_1');
  return decks
    .filter((d) => d.id !== 'sample_tthcm_quiz1')
    .map((d) => {
      if (
        hasNewQuiz1 &&
        d.id === 'tthcm_quiz_1' &&
        d.bestScore === null &&
        legacySample.bestScore !== null
      ) {
        return { ...d, bestScore: legacySample.bestScore };
      }
      return d;
    });
}

export function loadDecksFromStorage(): Deck[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveDecksToStorage(ALL_BUILT_IN_DECKS);
      return ALL_BUILT_IN_DECKS;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      saveDecksToStorage(ALL_BUILT_IN_DECKS);
      return ALL_BUILT_IN_DECKS;
    }
    const merged = mergeBuiltInDecks(parsed as Deck[], ALL_BUILT_IN_DECKS);
    const cleaned = migrateLegacySampleTthcm(merged);
    saveDecksToStorage(cleaned);
    return cleaned;
  } catch {
    return ALL_BUILT_IN_DECKS;
  }
}

export function reloadBuiltInMi4090Decks(currentDecks: readonly Deck[]): Deck[] {
  const merged = mergeBuiltInDecks(currentDecks, ALL_BUILT_IN_DECKS);
  const cleaned = migrateLegacySampleTthcm(merged);
  saveDecksToStorage(cleaned);
  return cleaned;
}

export function saveDecksToStorage(decks: Deck[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(decks));
  } catch {
    // Ignore quota errors silently in restricted storage contexts
  }
}

export function loadMistakeBank(): Record<string, MistakeRecord> {
  try {
    const raw = localStorage.getItem(MISTAKE_BANK_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, MistakeRecord>;
  } catch {
    return {};
  }
}

export function saveMistakeBank(bank: Record<string, MistakeRecord>): void {
  try {
    localStorage.setItem(MISTAKE_BANK_KEY, JSON.stringify(bank));
  } catch {
    // Ignore quota errors
  }
}

export function loadSavedDNhom(): number {
  try {
    const raw = localStorage.getItem(DNHOM_STORAGE_KEY);
    if (!raw) return 9.0;
    const val = parseFloat(raw);
    return Number.isFinite(val) && val >= 0 && val <= 10 ? val : 9.0;
  } catch {
    return 9.0;
  }
}

export function saveDNhom(val: number): void {
  try {
    localStorage.setItem(DNHOM_STORAGE_KEY, String(val));
  } catch {
    // Ignore storage errors
  }
}

export function downloadJsonFile(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
