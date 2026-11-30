import test from 'node:test';
import assert from 'node:assert/strict';
import { WELLS, GENEVA, score, classifyWells, classifyGeneva, dimerThreshold, interpretDimer, evaluationSteps } from './index.ts';

test('Wells: límites de tres niveles y puntuación decimal', () => {
  assert.equal(classifyWells(1.5), 'Baja');
  assert.equal(classifyWells(2), 'Moderada');
  assert.equal(classifyWells(6), 'Moderada');
  assert.equal(classifyWells(6.5), 'Alta');
  assert.equal(score(WELLS, { tvp: true, fc: true }), 4.5);
  assert.equal(score(WELLS, Object.fromEntries(WELLS.map(c => [c.id, true]))), 12.5);
});
test('Ginebra: límites revisados y simplificados', () => {
  for (const [n, category] of [[3, 'Baja'], [4, 'Intermedia'], [10, 'Intermedia'], [11, 'Alta']] as const) assert.equal(classifyGeneva(n), category);
  for (const [n, category] of [[1, 'Baja'], [2, 'Intermedia'], [4, 'Intermedia'], [5, 'Alta'], [9, 'Alta']] as const) assert.equal(classifyGeneva(n, true), category);
  assert.equal(score(GENEVA, { fc75: true }, true), 1);
  assert.equal(score(GENEVA, { fc95: true }, true), 2);
  const maximum = Object.fromEntries(GENEVA.map(c => [c.id, c.id !== 'fc75']));
  assert.equal(score(GENEVA, maximum), 22);
  assert.equal(score(GENEVA, maximum, true), 9);
});

test('Dímero D: YEARS y ajuste por edad son estrategias independientes', () => {
  assert.equal(dimerThreshold('years', 0, null), 1000);
  assert.equal(dimerThreshold('years', 1, 80), 500);
  assert.equal(dimerThreshold('years', 3, null), 500);
  assert.equal(dimerThreshold('age', 0, 50), 500);
  assert.equal(dimerThreshold('age', 3, 51), 510);
  assert.equal(dimerThreshold('age', 0, 80), 800);
  for (const age of [null, 17, 121, 30.5, NaN]) assert.equal(dimerThreshold('age', 0, age), null);
});
test('Exclusión estrictamente por debajo del umbral; datos incompletos no concluyen', () => {
  for (const threshold of [500, 800, 1000]) {
    assert.equal(interpretDimer(threshold - 0.1, threshold), 'excluded');
    assert.equal(interpretDimer(threshold, threshold), 'imaging');
    assert.equal(interpretDimer(threshold + 1, threshold), 'imaging');
  }
  for (const value of [null, -1, NaN, Infinity]) assert.equal(interpretDimer(value, 500), 'pending');
  assert.equal(interpretDimer(200, null), 'pending');
  assert.equal(interpretDimer(0, 500), 'excluded');
});

test('Asistente: adapta los pasos a cada rama diagnóstica', () => {
  assert.deepEqual(evaluationSteps(false, true, false, false, 0), ['probability', 'result']);
  assert.deepEqual(evaluationSteps(true, false, true, false, 0), ['probability', 'result']);
  assert.deepEqual(evaluationSteps(false, false, false, false, 0), ['probability', 'dimer', 'result']);
  assert.deepEqual(evaluationSteps(false, false, true, false, 0), ['probability', 'perc', 'dimer', 'result']);
  assert.deepEqual(evaluationSteps(false, false, true, true, 0), ['probability', 'perc', 'result']);
  assert.deepEqual(evaluationSteps(false, false, true, true, 1), ['probability', 'perc', 'dimer', 'result']);
});
