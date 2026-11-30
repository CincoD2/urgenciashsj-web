export type Criterion = { id: string; label: string; points: number; simplified?: number };
export const WELLS: Criterion[] = [
  { id: 'tvp', label: 'Signos clínicos de TVP (edema de pierna y dolor a la palpación)', points: 3 },
  { id: 'diagnostico', label: 'TEP más probable que otros diagnósticos', points: 3 },
  { id: 'fc', label: 'Frecuencia cardíaca >100 lpm', points: 1.5 },
  { id: 'inmovilizacion', label: 'Inmovilización ≥3 días o cirugía en las últimas 4 semanas', points: 1.5 },
  { id: 'antecedente', label: 'TVP o TEP previos', points: 1.5 },
  { id: 'hemoptisis', label: 'Hemoptisis', points: 1 },
  { id: 'cancer', label: 'Cáncer', points: 1 },
];
export const GENEVA: Criterion[] = [
  { id: 'edad', label: 'Edad >65 años', points: 1, simplified: 1 },
  { id: 'antecedente', label: 'TVP o TEP previos', points: 3, simplified: 1 },
  { id: 'cirugia', label: 'Cirugía con anestesia general o fractura de miembros inferiores en el último mes', points: 2, simplified: 1 },
  { id: 'cancer', label: 'Cáncer activo', points: 2, simplified: 1 },
  { id: 'dolor', label: 'Dolor unilateral en un miembro inferior', points: 3, simplified: 1 },
  { id: 'hemoptisis', label: 'Hemoptisis', points: 2, simplified: 1 },
  { id: 'fc75', label: 'Frecuencia cardíaca de 75–94 lpm', points: 3, simplified: 1 },
  { id: 'fc95', label: 'Frecuencia cardíaca ≥95 lpm', points: 5, simplified: 2 },
  { id: 'palpacion', label: 'Dolor a la palpación venosa profunda y edema unilateral', points: 4, simplified: 1 },
];
export const PERC = [
  'Edad ≥50 años', 'Frecuencia cardíaca ≥100 lpm', 'Saturación de oxígeno <95 %',
  'Hemoptisis', 'Uso de estrógenos', 'TVP o TEP previos',
  'Edema unilateral de pierna', 'Cirugía o traumatismo que requirieran hospitalización en las últimas 4 semanas',
];
export function score(criteria: Criterion[], selected: Record<string, boolean>, simplified = false) {
  return criteria.reduce((total, c) => total + (selected[c.id] ? (simplified ? c.simplified ?? c.points : c.points) : 0), 0);
}
export function classifyWells(n: number) { return n < 2 ? 'Baja' : n <= 6 ? 'Moderada' : 'Alta'; }
export function classifyGeneva(n: number, simplified = false) {
  return n <= (simplified ? 1 : 3) ? 'Baja' : n <= (simplified ? 4 : 10) ? 'Intermedia' : 'Alta';
}

export type DimerStrategy = 'years' | 'age';
export function dimerThreshold(strategy: DimerStrategy, years: number, age: number | null) {
  if (strategy === 'years') return years === 0 ? 1000 : 500;
  if (age === null || !Number.isInteger(age) || age < 18 || age > 120) return null;
  return age > 50 ? age * 10 : 500;
}
export function interpretDimer(value: number | null, threshold: number | null) {
  if (value === null || !Number.isFinite(value) || value < 0 || threshold === null) return 'pending';
  return value < threshold ? 'excluded' : 'imaging';
}

export function evaluationSteps(pregnancy: boolean, high: boolean, usePerc: boolean, percReady: boolean, percCount: number) {
  if (pregnancy || high) return ['probability', 'result'];
  if (!usePerc) return ['probability', 'dimer', 'result'];
  return percReady && percCount === 0 ? ['probability', 'perc', 'result'] : ['probability', 'perc', 'dimer', 'result'];
}
