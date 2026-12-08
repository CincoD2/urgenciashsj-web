import type { Metadata } from 'next';

import GuardiaClient from './GuardiaClient';

export const metadata: Metadata = {
  title: 'Herramienta de guardia',
  description: 'Herramientas para organizar equipos y descansos de guardia. Incluye Salvany Quiz, un trivial médico con preguntas MIR y práctica individual por especialidades.',
};

export default function GuardiaPage() {
  return <GuardiaClient />;
}
