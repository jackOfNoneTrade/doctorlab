import { SAMPLE_DECK } from '../data/sampleDeck';
import type { Deck } from '../types/quiz';

export const STORAGE_KEY = 'quiz_master_decks_v1';

export function loadDecksFromStorage(): Deck[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = [SAMPLE_DECK];
      saveDecksToStorage(initial);
      return initial;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const initial = [SAMPLE_DECK];
      saveDecksToStorage(initial);
      return initial;
    }
    return parsed as Deck[];
  } catch {
    return [SAMPLE_DECK];
  }
}

export function saveDecksToStorage(decks: Deck[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(decks));
  } catch {
    // Ignore quota errors silently in restricted storage contexts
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
