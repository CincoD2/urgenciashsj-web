import styles from './Abbreviations.module.css';

const DEFINITIONS: Record<string, string> = {
  FEU: 'Unidades equivalentes de fibrinógeno (Fibrinogen Equivalent Units). Compruebe que el laboratorio expresa el dímero D en estas unidades.',
  DDU: 'Unidades de dímero D (D-dimer Units). Son distintas de FEU: los umbrales de esta herramienta están expresados en FEU.',
  TEP: 'Tromboembolismo pulmonar.',
  TVP: 'Trombosis venosa profunda.',
  PERC: 'Criterios de exclusión de embolia pulmonar (Pulmonary Embolism Rule-out Criteria).',
  YEARS: 'Nombre del algoritmo que combina signos clínicos de TVP, hemoptisis y TEP como diagnóstico más probable con el dímero D.',
  AHA: 'Asociación Americana del Corazón (American Heart Association).',
  ACC: 'Colegio Americano de Cardiología (American College of Cardiology).',
  lpm: 'Latidos por minuto.',
  'ng/mL': 'Nanogramos por mililitro.',
  'µg/L': 'Microgramos por litro. 1 µg/L equivale a 1 ng/mL.',
};
const PATTERN = /(\b(?:FEU|DDU|TEP|TVP|PERC|YEARS|AHA|ACC|lpm)\b|ng\/mL|µg\/L)/g;

export default function Abbreviations({ text }: { text: string }) {
  return <>{text.split(PATTERN).map((part, i) => DEFINITIONS[part]
    ? <abbr key={i} className={styles.term} tabIndex={0} aria-label={`${part}: ${DEFINITIONS[part]}`}>{part}<span className={styles.tip} aria-hidden="true">{DEFINITIONS[part]}</span></abbr>
    : part)}</>;
}
