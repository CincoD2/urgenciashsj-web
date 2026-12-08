import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, categoryForTopic, normalizeTopic } from './catalog.ts';
import { advanceTurn, eligibleCategories, endGame, newGame, settleAnswer, TIMER_MS } from './rules.ts';
import type { GameState } from './types.ts';

function pending(state: GameState, deadline: number | null = null) {
  state.pending = { questionId: 'private-id', nonce: 'turn-token', deadline, answered: false, selected: null, correct: false, timedOut: false };
}
const challenge = () => newGame({ mode: 'challenge', names: ['Ana', 'Luis'], topics: [], rounds: 10 });

test('reserve suffixes normalize and specialties belong to only one area', () => {
  assert.equal(normalizeTopic('Cardiología· de reserva'), 'Cardiología');
  assert.equal(categoryForTopic('Digestivo y Cirugía Generalanulada'), 'digestivo');
  const topics = CATEGORIES.flatMap((c) => [...c.topics]);
  assert.equal(new Set(topics).size, topics.length);
});

test('six consecutive correct answers earn a badge, keep the team, then reopen the roulette', () => {
  const state = challenge(); state.activeCategory = 'neuro';
  for (let i = 1; i <= 6; i++) {
    pending(state);
    settleAnswer(state, 'neuro', 'C', 'C', 0);
    settleAnswer(state, 'neuro', 'C', 'A', 0); // repeated submission cannot alter or score again
    assert.equal(state.players[0].correct, i);
    assert.equal(state.players[0].streak, i);
    assert.equal(state.players[0].badges.includes('neuro'), i === 6);
    assert.equal(advanceTurn(state), true);
    assert.equal(state.turn, 0);
    assert.equal(state.activeCategory, i < 6 ? 'neuro' : null);
  }
  assert.equal(state.players[0].streak, 0);
  assert(!eligibleCategories(state).includes('neuro'));
  assert.equal(state.players[1].answered, 0);
});

test('a wrong answer resets the streak and passes the turn, preserving earned badges', () => {
  const state = challenge(); state.activeCategory = 'cardio';
  state.players[0].badges = ['neuro']; state.players[0].streak = 5;
  pending(state); settleAnswer(state, 'cardio', 'A', 'D', 0);
  assert.equal(state.players[0].streak, 0);
  assert.deepEqual(state.players[0].badges, ['neuro']);
  assert.equal(advanceTurn(state), true);
  assert.equal(state.turn, 1); assert.equal(state.activeCategory, null);
  assert.equal(advanceTurn(state), false, 'a retried next request cannot skip another team');
});

test('deadline is enforced at exactly 45 seconds and reload cannot reverse a timeout', () => {
  const state = challenge(); state.activeCategory = 'cardio'; state.players[0].streak = 5;
  pending(state, 1_000 + TIMER_MS);
  settleAnswer(state, 'cardio', 'A', 'A', 1_000 + TIMER_MS);
  assert.equal(state.players[0].correct, 0); assert.equal(state.players[0].streak, 0);
  assert.equal(state.pending?.timedOut, true); assert.equal(state.pending?.selected, null);
  const reloaded = JSON.parse(JSON.stringify(state)) as GameState;
  settleAnswer(reloaded, 'cardio', 'A', 'A', 2_000);
  assert.equal(reloaded.players[0].correct, 0); assert.equal(reloaded.players[0].answered, 1);
  advanceTurn(reloaded); assert.equal(reloaded.turn, 1);
});

test('the last area is only won after its sixth consecutive answer', () => {
  const state = challenge(); state.activeCategory = 'fundamentos';
  state.players[0].badges = CATEGORIES.slice(0, 5).map((c) => c.id);
  for (let i = 1; i <= 6; i++) {
    pending(state); settleAnswer(state, 'fundamentos', 'B', 'B', 0);
    assert.equal(state.finished, i === 6);
    if (i < 6) advanceTurn(state);
  }
  assert.equal(state.endedEarly, false); assert.equal(advanceTurn(state), false);
});

test('practice is individual and ends at the selected question count', () => {
  const state = newGame({ mode: 'practice', names: ['Ana', 'Luis'], topics: ['Cardiología'], rounds: 10 });
  assert.equal(state.players.length, 1);
  for (let i = 1; i <= 10; i++) {
    pending(state); settleAnswer(state, 'cardio', 'A', i % 2 ? 'A' : 'B', 0);
    assert.equal(state.finished, i === 10);
    assert.equal(state.players[0].streak, 0);
    if (i < 10) advanceTurn(state);
  }
  assert.equal(state.players[0].correct, 5); assert.deepEqual(state.players[0].badges, []);
});

test('ending early preserves scores, hides unanswered questions and prevents further turns', () => {
  const state = challenge(); state.players[0].badges = ['cardio']; state.players[0].correct = 8;
  pending(state); endGame(state);
  assert.equal(state.finished, true); assert.equal(state.endedEarly, true); assert.equal(state.pending, null);
  assert.equal(state.players[0].correct, 8); assert.deepEqual(state.players[0].badges, ['cardio']);
  assert.equal(advanceTurn(state), false);
  endGame(state); assert.equal(state.endedEarly, true);
});

test('unlimited practice continues past fixed limits and ends only on request', () => {
  const state = newGame({ mode: 'practice', names: ['Ana'], topics: ['Cardiología'], rounds: null });
  for (let i = 0; i < 75; i++) {
    pending(state);
    settleAnswer(state, 'cardio', 'A', i % 2 ? 'A' : 'B', 0);
    assert.equal(state.finished, false);
    assert.equal(advanceTurn(state), true);
  }
  assert.equal(state.players[0].answered, 75);
  const resumed = JSON.parse(JSON.stringify(state)) as GameState;
  assert.equal(resumed.rounds, null);
  pending(resumed, TIMER_MS);
  settleAnswer(resumed, 'cardio', 'A', null, TIMER_MS);
  assert.equal(resumed.finished, false, 'a timeout cannot end unlimited practice');
  endGame(resumed);
  assert.equal(resumed.finished, true);
  assert.equal(resumed.endedEarly, true);
  assert.equal(resumed.players[0].answered, 76);
});
