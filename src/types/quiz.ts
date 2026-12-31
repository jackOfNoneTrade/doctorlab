export type QuestionType = 'single' | 'multiple';
export type QuestionPart = 1 | 2;
export type ScoringPolicy = 'strict' | 'partial';
export type SubjectAccent = 'blue' | 'sage' | 'amber' | 'rose' | 'violet' | 'slate';

export interface Subject {
  id: string;
  code: string;
  name: string;
  description: string;
  accent: SubjectAccent;
  tags: string[];
  examNote?: string;
  enableHarmonicCalc?: boolean;
  createdAt: number;
  lastAccessedAt: number;
}

export interface Question {
  question: string;
  type: QuestionType;
  options: string[];
  correct: number[];
  explanation: string;

  // Backward-compatible MI4090 OOP extensions
  id?: string;
  number?: number;
  examId?: string;
  part?: QuestionPart;
  category?: string;
  tags?: string[];
  sourceFile?: string;
  title?: string;
  code?: string;
  hint?: string;
  shortExplanation?: string;
  detailedExplanation?: string;
}

export interface Deck {
  id: string;
  title: string;
  subject: string;
  description: string;
  createdAt: number;
  bestScore: number | null;
  questions: Question[];

  // Backward-compatible extensions
  subjectId?: string;
  tags?: string[];
  lastStudiedAt?: number;
  examId?: string;
  subtitle?: string;
  durationMinutes?: number;
  focus?: string;
  builtIn?: boolean;
  builtInVersion?: number;
}

/** Raw JSON schema authored by exam-gen workers (exams_*.json) */
export interface Mi4090RawOption {
  key: string;
  text: string;
}

export interface Mi4090RawQuestion {
  id: string;
  number: number;
  examId: string;
  part: QuestionPart;
  type: QuestionType;
  category: string;
  tags?: string[];
  sourceFile?: string;
  title?: string;
  prompt: string;
  code?: string;
  options: Mi4090RawOption[];
  correctAnswers: string[];
  hint?: string;
  shortExplanation?: string;
  detailedExplanation?: string;
}

export interface Mi4090RawExam {
  examId: string;
  title: string;
  subtitle?: string;
  durationMinutes?: number;
  focus?: string;
  questions: Mi4090RawQuestion[];
}

export interface Mi4090RawBundle {
  exams: Mi4090RawExam[];
}

export type QuizMode = 'study' | 'exam';

export interface SessionOption {
  text: string;
  isCorrect: boolean;
}

export interface SessionQuestion {
  rawRef: Question;
  id: string;
  number?: number;
  part: QuestionPart;
  category?: string;
  tags: string[];
  sourceFile?: string;
  title?: string;
  question: string;
  code?: string;
  isMultiple: boolean;
  options: SessionOption[];
  hint: string;
  shortExplanation: string;
  detailedExplanation: string;
  explanation: string;
  selected: number[];
  checked: boolean;
  hintRevealed: boolean;
  userShortExplanation: string;
  flagged: boolean;
}

export interface QuizSession {
  deckId: string;
  deckTitle: string;
  subjectId?: string;
  enableHarmonicCalc?: boolean;
  mode: QuizMode;
  scoringPolicy: ScoringPolicy;
  shuffleQ: boolean;
  shuffleA: boolean;
  isRetryWrong: boolean;
  isVirtualDrill?: boolean;
  timeLimitSeconds: number | null;
  startedAt: number;
  questions: SessionQuestion[];
  currentIndex: number;
}

export interface QuestionScoreDetail {
  score: number; // 0..1 normalized weight
  status: 'correct' | 'partial' | 'wrong' | 'unanswered';
}

export interface CategoryScoreBreakdown {
  category: string;
  correct: number;
  partial: number;
  total: number;
  earned: number;
}

export interface QuizResultSummary {
  correctCount: number;
  partialCount: number;
  wrongCount: number;
  total: number;
  earnedPoints: number;
  percentage: number;
  score10: number;
  score10Formatted: string;
  score10Exact: number;
  elapsedSeconds: number;
  byPart: {
    part1: { correct: number; total: number; earned: number };
    part2: { correct: number; partial: number; total: number; earned: number };
  };
  byCategory: CategoryScoreBreakdown[];
}

export interface MistakeRecord {
  questionId: string;
  deckId: string;
  category?: string;
  wrongCount: number;
  lastWrongAt: number;
  mastered: boolean;
}

export type AppView = 'dashboard' | 'library' | 'import' | 'prompt' | 'quiz' | 'result';
