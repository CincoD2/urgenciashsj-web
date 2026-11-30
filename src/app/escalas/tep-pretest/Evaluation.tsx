'use client';

import { useState, useRef, type Dispatch, type SetStateAction, type ReactNode } from 'react';
import styles from './Evaluation.module.css';
import Abbreviations from './Abbreviations';
import InformeCopiable from '@/components/InformeCopiable';
import { WELLS, GENEVA, PERC, score, classifyWells, classifyGeneva, dimerThreshold, interpretDimer, evaluationSteps, type DimerStrategy } from '@/clinical/tepPretest';

type Selection = Record<string, boolean>;
const YEARS = [{ id: 'tvp', label: 'Signos clínicos de TVP' }, { id: 'hemoptisis', label: 'Hemoptisis' }, { id: 'diagnostico', label: 'TEP como diagnóstico más probable' }];
function Step({ title, children }: { title: string; children: ReactNode }) {
  return <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5"><h3 className="text-lg font-semibold text-[#2b5d68]"><Abbreviations text={title} /></h3>{children}</section>;
}
export default function Evaluation({ wells, geneva, perc, setPerc, scale }: {
  wells: Selection; geneva: Selection; perc: Selection; setPerc: Dispatch<SetStateAction<Selection>>;
  scale: (geneva: boolean) => ReactNode;
}) {
  const [step, setStep] = useState('probability');
  const heading = useRef<HTMLHeadingElement>(null);
  const [method, setMethod] = useState('wells');
  const [pregnancy, setPregnancy] = useState(false);
  const [confirmed, setConfirmed] = useState('');
  const [percConfirmed, setPercConfirmed] = useState('');
  const [strategy, setStrategy] = useState<DimerStrategy>('years');
  const [age, setAge] = useState('');
  const [dimer, setDimer] = useState('');
  const [extraYears, setExtraYears] = useState<Selection>({});
  const selected = method === 'wells' ? wells : geneva;
  const criteria = method === 'wells' ? WELLS : GENEVA;
  const n = score(criteria, selected);
  const category = method === 'wells' ? classifyWells(n) : classifyGeneva(n);
  const fingerprint = JSON.stringify([method, selected, pregnancy]);
  const ready = confirmed === fingerprint;
  const high = category === 'Alta';
  const usePerc = method === 'wells' && n < 2;
  const percKey = JSON.stringify([fingerprint, perc]);
  const percReady = percConfirmed === percKey;
  const percCount = PERC.filter((_, i) => perc[i]).length;
  const excludedPerc = ready && usePerc && percReady && percCount === 0;
  const needDimer = ready && !high && (!usePerc || (percReady && percCount > 0));
  const yearsSelected = method === 'wells' ? wells : { ...extraYears, hemoptisis: geneva.hemoptisis };
  const years = YEARS.filter(c => yearsSelected[c.id]).length;
  const numericAge = age.trim() === '' ? null : Number(age);
  const threshold = dimerThreshold(strategy, years, numericAge);
  const numericDimer = dimer.trim() === '' ? null : Number(dimer.replace(',', '.'));
  const interpretation = interpretDimer(numericDimer, threshold);
  const result = pregnancy ? 'Embarazo: utilizar el algoritmo YEARS adaptado al embarazo. Este recorrido general no emite una conclusión de exclusión.'
    : !ready ? 'Complete la probabilidad clínica y pulse «Siguiente».'
    : high ? 'Realizar prueba de imagen diagnóstica. La probabilidad clínica alta requiere imagen sin utilizar el dímero D para excluir TEP.'
    : excludedPerc ? 'TEP descartado mediante PERC en el contexto clínico adecuado. No se requieren más pruebas diagnósticas para TEP.'
    : usePerc && !percReady ? 'Complete PERC y pulse «Siguiente».'
    : interpretation === 'pending' ? 'Introduzca los datos del dímero D para completar la evaluación.'
    : interpretation === 'excluded' ? `TEP descartado mediante ${strategy === 'years' ? 'YEARS' : 'dímero D ajustado por edad'} en el contexto clínico adecuado.`
    : `Realizar prueba de imagen diagnóstica: dímero D de ${numericDimer} ng/mL FEU, igual o superior al umbral de ${threshold} ng/mL FEU${strategy === 'years' ? ` (YEARS: ${years} criterios)` : ' (ajuste por edad)'}. Este resultado no confirma por sí solo un TEP.`;
  const final = !pregnancy && ready && (high || excludedPerc || (needDimer && interpretation !== 'pending'));
  const report = final ? [
    'EVALUACIÓN CLÍNICA DE SOSPECHA DE TEP',
    `${method === 'wells' ? 'Wells' : 'Ginebra revisada'}: ${n.toLocaleString('es-ES')} puntos. Probabilidad ${category.toLowerCase()}.`,
    'Criterios presentes:', ...criteria.filter(c => selected[c.id]).map(c => `- ${c.label}`),
    ...(!criteria.some(c => selected[c.id]) ? ['Ninguno.'] : []), 'Resto de criterios ausentes.',
    ...(usePerc && percReady && !high ? [`PERC: ${percCount} de 8 criterios presentes.`, ...PERC.filter((_, i) => perc[i]).map(label => `- ${label}`)] : []),
    ...(needDimer ? [strategy === 'years' ? `YEARS: ${years} criterios presentes.\n${YEARS.filter(c => yearsSelected[c.id]).map(c => `- ${c.label}`).join('\n') || 'Ninguno.'}` : `Edad: ${age} años. Estrategia de dímero D ajustado por edad.`, `Dímero D: ${numericDimer} ng/mL FEU. Umbral de exclusión: <${threshold} ng/mL FEU.`] : []), result,
  ].join('\n') : null;

  const route = evaluationSteps(pregnancy, high, usePerc, percReady, percCount);
  const current = step !== 'probability' && !ready ? 'probability' : (step === 'dimer' || step === 'result') && usePerc && !percReady && !pregnancy ? 'perc' : step === 'result' && !final && !pregnancy ? (needDimer ? 'dimer' : 'perc') : route.includes(step) ? step : 'probability';
  const index = route.indexOf(current);
  const labels: Record<string, string> = { probability: 'Probabilidad clínica', perc: 'PERC', dimer: 'Dímero D', result: 'Resultado' };
  function navigate(next: string) {
    setStep(next);
    requestAnimationFrame(() => { heading.current?.focus(); heading.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  }
  function forward() {
    if (current === 'probability') {
      setConfirmed(fingerprint);
      navigate(pregnancy || high ? 'result' : usePerc ? 'perc' : 'dimer');
    } else if (current === 'perc') {
      setPercConfirmed(percKey);
      navigate(percCount === 0 ? 'result' : 'dimer');
    } else if (current === 'dimer' && interpretation !== 'pending') navigate('result');
  }
  return <div className="space-y-5">
    <div className={styles.intro}><p className={styles.kicker}>Asistente de evaluación</p><h2 ref={heading} tabIndex={-1} className={styles.heading}><Abbreviations text={labels[current]} /></h2><p className="text-sm text-slate-600">Paso {index + 1} de {route.length}. Puede retroceder para modificar las respuestas.</p></div>
    <ol className={styles.progress} aria-label="Progreso de la evaluación">{route.map((id, i) => <li key={id} className={i === index ? styles.current : i < index ? styles.completed : ''}><button type="button" disabled={i > index} aria-current={i === index ? 'step' : undefined} onClick={() => navigate(id)}><span className={styles.number}>{i < index ? '✓' : i + 1}</span><span>{labels[id]}</span></button></li>)}</ol>
    {current === 'probability' && <Step title="Estime la probabilidad clínica">
      <p className="text-sm text-slate-600">Tras la anamnesis y exploración, complete una de las escalas. Recorrido para adultos; las categorías no representan porcentajes exactos.</p>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={pregnancy} onChange={e => setPregnancy(e.target.checked)} />Paciente embarazada</label>
      {pregnancy ? <p className="rounded-xl bg-amber-50 p-4 text-sm">Se requiere el algoritmo YEARS adaptado al embarazo. Este asistente general no emitirá una conclusión de exclusión.</p> : <>
        <div className="selector-botones">{[{ id: 'wells', label: 'Wells' }, { id: 'geneva', label: 'Ginebra revisada' }].map(m => <button type="button" key={m.id} aria-pressed={method === m.id} className={`selector-btn ${method === m.id ? 'activo' : ''}`} onClick={() => setMethod(m.id)}>{m.label}</button>)}</div>
        {scale(method === 'geneva')}
      </>}
    </Step>}
      {current === 'perc' && <Step title="Compruebe los criterios PERC">
        <p className="text-sm"><Abbreviations text={"Wells <2: marque los criterios presentes. Ninguno presente permite excluir TEP mediante PERC en el contexto clínico adecuado."} /></p>
        <div className="criterios"><button type="button" aria-pressed={percCount === 0} className={`criterio-btn ${percCount === 0 ? 'activo-verde' : ''}`} onClick={() => setPerc({})}><span>Ningún criterio</span></button>{PERC.map((label, i) => <button type="button" key={label} aria-pressed={!!perc[i]} className={`criterio-btn ${perc[i] ? 'activo-rojo' : ''}`} onClick={() => setPerc(prev => ({ ...prev, [i]: !prev[i] }))}><span><Abbreviations text={label} /></span></button>)}</div>
      </Step>}
      {current === 'dimer' && <Step title="Interprete el dímero D">
        <p className="text-sm"><Abbreviations text={"Seleccione una estrategia. YEARS y ajuste por edad son alternativas. Utilice resultados en ng/mL FEU (equivalentes a µg/L FEU); no introduzca valores en DDU."} /></p>
        <div className="selector-botones">{([{ id: 'years', label: 'YEARS' }, { id: 'age', label: 'Ajuste por edad' }] as const).map(s => <button type="button" key={s.id} aria-pressed={strategy === s.id} className={`selector-btn ${strategy === s.id ? 'activo' : ''}`} onClick={() => setStrategy(s.id)}><Abbreviations text={s.label} /></button>)}</div>
        {strategy === 'years' ? <>
          <p className="text-sm">{method === 'wells' ? 'Criterios reutilizados de Wells. Modifíquelos en la escala si procede.' : 'La hemoptisis se reutiliza de Ginebra. Seleccione los otros criterios YEARS presentes.'}</p>
          <div className="criterios">{YEARS.map(c => <button type="button" key={c.id} disabled={method === 'wells' || c.id === 'hemoptisis'} aria-pressed={!!yearsSelected[c.id]} className={`criterio-btn ${yearsSelected[c.id] ? 'activo-rojo' : ''}`} onClick={() => setExtraYears(prev => ({ ...prev, [c.id]: !prev[c.id] }))}><span><Abbreviations text={c.label} /></span><span className="puntos">{yearsSelected[c.id] ? 'Presente' : 'Ausente'}</span></button>)}</div>
          <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
            <p className={years === 0 ? 'font-semibold text-[#2b5d68]' : 'text-slate-600'}><Abbreviations text="YEARS 0: dímero D <1000 ng/mL FEU permite excluir TEP; ≥1000 indica prueba de imagen." /></p>
            <p className={years >= 1 ? 'font-semibold text-[#2b5d68]' : 'text-slate-600'}><Abbreviations text="YEARS ≥1: dímero D <500 ng/mL FEU permite excluir TEP; ≥500 indica prueba de imagen." /></p>
          </div>
        </> : <label className="block text-sm">Edad (años)<input type="number" min="18" max="120" step="1" className="ml-2 w-24 rounded-lg border p-2" value={age} onChange={e => setAge(e.target.value)} /><span className="mt-2 block text-slate-600"><Abbreviations text={"Hasta 50 años: <500. Mayores de 50: <edad ×10 ng/mL FEU."} /></span></label>}
        <label className="block text-sm"><Abbreviations text={"Dímero D (ng/mL FEU)"} /><input type="text" inputMode="decimal" className="ml-2 w-36 rounded-lg border p-2" value={dimer} onChange={e => setDimer(e.target.value)} placeholder="Introducir valor" /></label>
        {threshold !== null && <div className="space-y-1 text-sm text-[#2b5d68]">
          <p>Excluir TEP si dímero D <strong>&lt;{threshold} <Abbreviations text="ng/mL FEU" /></strong>.</p>
          <p>Realizar prueba de imagen si dímero D <strong>≥{threshold} <Abbreviations text="ng/mL FEU" /></strong>.</p>
        </div>}
        {strategy === 'age' && threshold === null && <p className="text-sm text-amber-800">Introduzca una edad válida entre 18 y 120 años.</p>}
        {dimer.trim() !== '' && (numericDimer === null || !Number.isFinite(numericDimer) || numericDimer < 0) && <p className="text-sm text-amber-800">Introduzca un dímero D numérico igual o mayor que cero.</p>}
      </Step>}
    {current === 'result' && <Step title="Conclusión de la evaluación">
      <div aria-live="polite" className={`resultado ${final ? excludedPerc || (needDimer && interpretation === 'excluded') ? 'verde' : 'amarillo' : 'amarillo'}`}><Abbreviations text={result} /></div>
      {!pregnancy && <div className={styles.summary}><span>{method === 'wells' ? 'Wells' : 'Ginebra revisada'}: <strong>{n.toLocaleString('es-ES')} puntos · {category.toLowerCase()}</strong></span>{usePerc && percReady && <span>PERC: <strong>{percCount} criterios presentes</strong></span>}{needDimer && <span>Dímero D: <strong>{numericDimer} <Abbreviations text="ng/mL FEU" /></strong> · umbral &lt;{threshold}</span>}</div>}
      <InformeCopiable texto={report} />
    </Step>}
    <div className={styles.navigation}>
      <button type="button" className="selector-btn" disabled={index === 0} onClick={() => navigate(route[index - 1])}>Anterior</button>
      <span className={styles.position} aria-live="polite">{index + 1} / {route.length}</span>
      {current !== 'result' ? <button type="button" className="selector-btn activo" disabled={current === 'dimer' && interpretation === 'pending'} onClick={forward}>{current === 'dimer' || (current === 'probability' && (high || pregnancy)) || (current === 'perc' && percCount === 0) ? 'Ver resultado' : 'Siguiente'}</button> : <button type="button" className="selector-btn" onClick={() => navigate('probability')}>Revisar evaluación</button>}
    </div>
    {current === 'dimer' && interpretation === 'pending' && <p className="text-sm text-slate-600">Complete los datos válidos del dímero D para ver el resultado.</p>}
  </div>;
}
