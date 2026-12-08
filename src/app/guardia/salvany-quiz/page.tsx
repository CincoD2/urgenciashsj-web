import type { Metadata } from 'next';
import QuizClient from './QuizClient';

export const metadata: Metadata = {
  title: 'Salvany Quiz',
  description: 'Preguntas MIR, seis áreas y un reto compartido durante la guardia.',
  robots: { index: false, follow: false },
};

export default function SalvanyQuizPage() { return <QuizClient />; }
