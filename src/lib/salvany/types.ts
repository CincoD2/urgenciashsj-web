import type { CategoryId, OptionKey } from './catalog';

export type QuestionPayload = {
  prompt: string;
  options: { key: OptionKey; text: string }[];
  correct: OptionKey;
  images: string[];
};
export type Player = { name: string; color: string; badges: CategoryId[]; correct: number; answered: number; streak: number };
export type GameState = {
  version: 2;
  endedEarly: boolean;
  activeCategory: CategoryId | null;
  mode: 'challenge' | 'practice';
  players: Player[];
  topics: string[];
  categories: CategoryId[];
  rounds: number | null;
  turn: number;
  issued: string[];
  finished: boolean;
  pending: null | {
    questionId: string;
    nonce: string;
    deadline: number | null;
    answered: boolean;
    selected: OptionKey | null;
    correct: boolean;
    timedOut: boolean;
  };
};
export type PublicGame = Omit<GameState, 'issued' | 'pending'> & {
  id: string;
  questionCount: number;
  serverNow: number;
  question: null | {
    nonce: string;
    category: CategoryId;
    topic: string;
    year: number;
    number: string;
    prompt: string;
    options: QuestionPayload['options'];
    images: string[];
    deadline: number | null;
    result: null | { correct: boolean; correctOption: OptionKey; selected: OptionKey | null; timedOut: boolean };
  };
};
export type Catalog = { categories: { id: CategoryId; count: number; topics: { name: string; count: number }[] }[]; total: number };
