import { CATEGORIES, PLAYER_COLORS, type CategoryId, type OptionKey } from './catalog.ts';
import type { GameState } from './types.ts';

export const BADGE_STREAK = 6;
export const TIMER_MS = 45_000;

export function newGame(input: { mode: 'challenge' | 'practice'; names: string[]; topics: string[]; rounds: number | null }): GameState {
  return {
    version: 2, endedEarly: false, activeCategory: null,
    mode: input.mode,
    players: (input.mode === 'practice' ? input.names.slice(0, 1) : input.names).map((name, index) => ({ name: name.trim() || (input.mode === 'practice' ? 'Jugador' : `Equipo ${index + 1}`), color: PLAYER_COLORS[index], badges: [], correct: 0, answered: 0, streak: 0 })),
    topics: input.topics,
    categories: CATEGORIES.map((category) => category.id),
    rounds: input.rounds,
    turn: 0, issued: [], finished: false, pending: null,
  };
}

export function eligibleCategories(state: GameState): CategoryId[] {
  if (state.mode === 'practice') return state.categories;
  const badges = state.players[state.turn].badges;
  return state.categories.filter((id) => !badges.includes(id));
}

// Idempotent: a response cannot score twice or change a previously submitted answer.
export function settleAnswer(state: GameState, category: CategoryId, correct: OptionKey, selected: OptionKey | null, now: number): void {
  const pending = state.pending;
  if (!pending || pending.answered) return;
  const timedOut = pending.deadline !== null && now >= pending.deadline;
  pending.answered = true;
  pending.selected = timedOut ? null : selected;
  pending.timedOut = timedOut;
  pending.correct = !timedOut && selected === correct;
  const player = state.players[state.turn];
  player.answered++;
  if (pending.correct) {
    player.correct++;
    if (state.mode === 'challenge') {
      player.streak++;
      if (player.streak === BADGE_STREAK && !player.badges.includes(category)) player.badges.push(category);
    }
  }
  if (!pending.correct && state.mode === 'challenge') player.streak = 0;
  state.finished = state.mode === 'challenge'
    ? player.badges.length === state.categories.length
    : state.rounds !== null && state.players.reduce((sum, p) => sum + p.answered, 0) >= state.rounds * state.players.length;
}

// Advance only after displaying the result. A correct answer keeps the team and area;
// earning the badge opens the roulette again, and a miss passes the turn.
export function advanceTurn(state: GameState): boolean {
  if (state.finished || !state.pending?.answered) return false;
  if (state.mode === 'challenge') {
    if (!state.pending.correct) {
      state.turn = (state.turn + 1) % state.players.length;
      state.activeCategory = null;
    } else if (state.activeCategory && state.players[state.turn].badges.includes(state.activeCategory)) {
      state.players[state.turn].streak = 0;
      state.activeCategory = null;
    }
  }
  state.pending = null;
  return true;
}

export function endGame(state: GameState): void {
  if (state.finished) return;
  state.finished = true;
  state.endedEarly = true;
  // Ending a game never reveals an unanswered question's correct option.
  if (!state.pending?.answered) state.pending = null;
}
