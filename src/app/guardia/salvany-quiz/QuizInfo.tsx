import { QUIZ_FAQ } from '@/lib/salvany/seo';
import styles from './quiz.module.css';

// Rendered in the initial HTML; describes the game without exposing the question bank.
export default function QuizInfo() {
  return <section className={styles.searchInfo} aria-labelledby="quiz-about-title">
    <div className={styles.searchOverview}>
      <p className={styles.eyebrow}>REPASO DE MEDICINA ONLINE</p>
      <h2 id="quiz-about-title">Preguntas MIR y trivial médico para repasar jugando</h2>
      <p><strong>Salvany Quiz</strong> reúne más de 6.000 preguntas de exámenes MIR de 2000 a 2026. Combina un juego de medicina por equipos con test MIR individuales para poner a prueba tus conocimientos.</p>
      <p>Elige el modo práctica para repasar el examen MIR por especialidades, o comparte un trivial MIR con tus compañeros y completa las seis áreas médicas. Las preguntas se presentan al azar y la respuesta oficial se muestra después de contestar.</p>
    </div>
    <div className={styles.searchFaq} aria-label="Preguntas frecuentes sobre Salvany Quiz">
      {QUIZ_FAQ.map((item) => <details key={item.question}><summary>{item.question}</summary><p>{item.answer}</p></details>)}
    </div>
  </section>;
}
