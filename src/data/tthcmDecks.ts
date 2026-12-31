import type { Deck } from '../types/quiz';
import rawTthcmDecks from './tthcmQuizzesBundle.json';

export const TTHCM_PACK_VERSION = 2;

export const BUILT_IN_TTHCM_DECKS: Deck[] = (rawTthcmDecks as Deck[]).map(
  (deck) => ({
    ...deck,
    builtIn: true,
    builtInVersion: TTHCM_PACK_VERSION,
  }),
);
