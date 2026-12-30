export type QuestionType = 'single' | 'multiple';

export interface Question {
  question: string;
  type: QuestionType;
  options: string[];
  correct: number[];
  explanation: string;
}

export interface Deck {
  id: string;
  title: string;
  subject: string;
  description: string;
  createdAt: number;
  bestScore: number | null;
  questions: Question[];
}

export type QuizMode = 'study' | 'exam';

export interface SessionOption {
  text: string;
  isCorrect: boolean;
}

export interface SessionQuestion {
  rawRef: Question;
  question: string;
  isMultiple: boolean;
  options: SessionOption[];
  explanation: string;
  selected: number[];
  checked: boolean;
}

export interface QuizSession {
  deckId: string;
  deckTitle: string;
  mode: QuizMode;
  shuffleQ: boolean;
  shuffleA: boolean;
  isRetryWrong: boolean;
  questions: SessionQuestion[];
  currentIndex: number;
}

export interface QuizResultSummary {
  correctCount: number;
  wrongCount: number;
  total: number;
  percentage: number;
  score10: number;
  score10Formatted: string;
}

export type AppView = 'library' | 'import' | 'prompt' | 'quiz' | 'result';
