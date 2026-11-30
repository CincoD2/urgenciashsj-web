'use client';

import { useState } from 'react';
import { SiteButton } from '@/components/ui/SiteButton';
import Evaluation from './Evaluation';
import Abbreviations from './Abbreviations';
import InformeCopiable from '@/components/InformeCopiable';
import { WELLS, GENEVA, PERC, score, classifyWells, classifyGeneva, type Criterion } from '@/clinical/tepPretest';

function Scale({ geneva = false, selected, setSelected, embedded = false }: { embedded?: boolean; geneva?: boolean; selected: Record<string, boolean>; setSelected: React.Dispatch<React.SetStateAction<Record<string, boolean>>> }) {
  const headingId = `${embedded ? 'evaluacion-' : ''}${geneva ? 'ginebra' : 'wells'}`;
  const none = !Object.values(selected).some(Boolean);
  const criteria = geneva ? GENEVA : WELLS;
  const n = score(criteria, selected);
  const simple = score(criteria, selected, true);
  const category = geneva ? classifyGeneva(n) : classifyWells(n);
  const title = geneva ? 'Ginebra revisada' : 'Wells para TEP';
  const result = `${title}: ${n.toLocaleString('es-ES')} puntos. Probabilidad ${category.toLowerCase()}.`;
  const binary = geneva ? `Ginebra simplificada: ${simple} puntos. Probabilidad ${classifyGeneva(simple, true).toLowerCase()}. TEP ${simple <= 2 ? 'improbable' : 'probable'} (modelo de dos niveles).` : `TEP ${n <= 4 ? 'improbable (≤4)' : 'probable (>4)'} según Wells modificado.`;
  function toggle(c: Criterion) {
    setSelected(prev => ({ ...prev, [c.id]: !prev[c.id], ...(c.id === 'fc75' ? { fc95: false } : c.id === 'fc95' ? { fc75: false } : {}) }));
  }
  return <section className="space-y-4" aria-labelledby={headingId}>
    <h2 id={headingId} className="text-xl font-semibold">{title}{geneva && ' y simplificada'}</h2>
    <p className="text-sm text-slate-600">Marque los criterios presentes. Los no marcados se consideran ausentes. {geneva && 'Las dos opciones de frecuencia cardíaca son excluyentes. Puntos: revisada / simplificada.'}</p>
    <div className="criterios"><button type="button" aria-pressed={none} className={`criterio-btn ${none ? 'activo-verde' : ''}`} onClick={() => setSelected({})}><span>Ningún criterio</span><span className="puntos">0</span></button>{criteria.map(c => <button type="button" key={c.id} aria-pressed={!!selected[c.id]} className={`criterio-btn ${selected[c.id] ? 'activo-rojo' : ''}`} onClick={() => toggle(c)}><span><Abbreviations text={c.label} /></span><span className="puntos">+{c.points.toLocaleString('es-ES')}{geneva && ` / +${c.simplified}`}</span></button>)}</div>
    <div className="escala-footer"><button type="button" className="reset-btn" onClick={() => setSelected({})}>Reiniciar {title}</button>
      <div aria-live="polite" className={`resultado ${category === 'Baja' ? 'verde' : category === 'Alta' ? 'rojo' : 'amarillo'}`}>
        <div><p><Abbreviations text={result} /></p><p className="mt-2 text-sm"><Abbreviations text={binary} /></p></div>
      </div>
    </div>
    <p className="text-sm text-slate-600">{geneva ? 'Revisada: baja 0–3 · intermedia 4–10 · alta ≥11. Simplificada: baja 0–1 · intermedia 2–4 · alta ≥5; TEP improbable 0–2 y probable ≥3.' : 'Wells estándar: baja <2 · moderada 2–6 · alta >6. Wells modificado: TEP improbable ≤4 y probable >4.'}</p>
    {!embedded && <InformeCopiable texto={`${result}\n${binary}\nCriterios presentes:\n${criteria.filter(c => selected[c.id]).map(c => `- ${c.label}`).join('\n') || 'Ninguno.'}\nResto de criterios ausentes.`} />}
  </section>;
}

function Perc({ wells, selected, setSelected }: { wells: number; selected: Record<string, boolean>; setSelected: React.Dispatch<React.SetStateAction<Record<string, boolean>>> }) {
  const n = PERC.filter((_, i) => selected[i]).length;
  const applicable = wells < 2;
  const message = !applicable
    ? 'PERC no aplicable: la puntuación de Wells es ≥2. Continuar el estudio diagnóstico según la probabilidad clínica.'
    : n === 0
      ? 'PERC negativo: ningún criterio presente. Con Wells <2, permite descartar TEP sin más pruebas diagnósticas en el contexto clínico adecuado.'
      : 'PERC positivo: no permite descartar TEP. Continuar el estudio diagnóstico según la probabilidad clínica.';
  return <section className="space-y-4" aria-labelledby="perc"><h2 id="perc" className="text-xl font-semibold"><Abbreviations text={"PERC · Criterios de exclusión de TEP"} /></h2>
    <p className="text-sm text-slate-600">Usar solo si Wells es menor de 2. Marque los criterios presentes; los no marcados se consideran ausentes.</p>
    <p className="rounded-xl bg-slate-50 p-3 text-sm">Wells actual: <strong>{wells.toLocaleString('es-ES')} puntos</strong><Abbreviations text={". Complete Wells en su pestaña antes de interpretar PERC."} /></p>
    <div className="criterios">
      <button type="button" aria-pressed={n === 0} className={`criterio-btn ${n === 0 ? 'activo-verde' : ''}`} onClick={() => setSelected({})}><span>Ningún criterio</span><span className="puntos">0</span></button>
      {PERC.map((label, i) => <button type="button" key={label} aria-pressed={!!selected[i]} className={`criterio-btn ${selected[i] ? 'activo-rojo' : ''}`} onClick={() => setSelected(prev => ({ ...prev, [i]: !prev[i] }))}><span><Abbreviations text={label} /></span><span className="puntos">+1</span></button>)}
    </div>
    <button type="button" className="reset-btn" onClick={() => setSelected({})}><Abbreviations text={"Reiniciar PERC"} /></button>
    <div aria-live="polite" className={`resultado ${applicable && n === 0 ? 'verde' : 'amarillo'}`}><div><p>{n} de 8 criterios presentes</p><p className="mt-2 text-sm"><Abbreviations text={message} /></p></div></div>
    <InformeCopiable texto={`PERC: ${n} de 8 criterios presentes.\nWells: ${wells.toLocaleString('es-ES')} puntos.\nCriterios presentes:\n${PERC.filter((_, i) => selected[i]).map(label => `- ${label}`).join('\n') || 'Ninguno.'}\nResto de criterios ausentes.\n${message}`} />
  </section>;
}

export default function TepPretest() {
  const [activeTab, setActiveTab] = useState('evaluacion');
  const [wells, setWells] = useState<Record<string, boolean>>({});
  const [geneva, setGeneva] = useState<Record<string, boolean>>({});
  const [perc, setPerc] = useState<Record<string, boolean>>({});
  const tabs = [{ id: 'evaluacion', label: 'Evaluación clínica' }, { id: 'wells', label: 'Wells' }, { id: 'perc', label: 'PERC' }, { id: 'ginebra', label: 'Ginebra' }];
  return <main className="escala-wrapper space-y-6" style={{ padding: 24 }}>
    <h1 className="text-2xl font-semibold"><Abbreviations text={"TEP · Probabilidad clínica pretest"} /></h1>
    <p><Abbreviations text={"Reglas de decisión clínica para adultos con sospecha de tromboembolismo pulmonar agudo. Basadas en la figura 1 y la tabla 3 de la guía AHA/ACC multisocietaria de 2026."} /></p>
    <div role="tablist" aria-label="Escalas de TEP" className="flex flex-wrap gap-2 border-b border-[#dfe9eb] pb-4">
      {tabs.map((tab, i) => <SiteButton role="tab" key={tab.id} id={`tab-${tab.id}`} aria-controls={`panel-${tab.id}`} aria-selected={activeTab === tab.id} tabIndex={activeTab === tab.id ? 0 : -1} variant={activeTab === tab.id ? 'primary' : 'secondary'} onClick={() => setActiveTab(tab.id)} onKeyDown={event => {
        const next = event.key === 'ArrowRight' ? (i + 1) % tabs.length : event.key === 'ArrowLeft' ? (i + tabs.length - 1) % tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : null;
        if (next !== null) { event.preventDefault(); setActiveTab(tabs[next].id); document.getElementById(`tab-${tabs[next].id}`)?.focus(); }
      }}><Abbreviations text={tab.label} /></SiteButton>)}
    </div>
    <div role="tabpanel" id="panel-evaluacion" aria-labelledby="tab-evaluacion" hidden={activeTab !== 'evaluacion'}><Evaluation wells={wells} geneva={geneva} perc={perc} setPerc={setPerc} scale={isGeneva => <Scale key={isGeneva ? 'geneva' : 'wells'} embedded geneva={isGeneva} selected={isGeneva ? geneva : wells} setSelected={isGeneva ? setGeneva : setWells} />} /></div>
    <div role="tabpanel" id="panel-wells" aria-labelledby="tab-wells" hidden={activeTab !== 'wells'}><Scale selected={wells} setSelected={setWells} /></div>
    <div role="tabpanel" id="panel-perc" aria-labelledby="tab-perc" hidden={activeTab !== 'perc'}><Perc wells={score(WELLS, wells)} selected={perc} setSelected={setPerc} /></div>
    <div role="tabpanel" id="panel-ginebra" aria-labelledby="tab-ginebra" hidden={activeTab !== 'ginebra'}><Scale geneva selected={geneva} setSelected={setGeneva} /></div>
    <aside className="rounded-xl bg-slate-50 p-4 text-sm space-y-3"><h2 className="font-semibold">Interpretación y referencias</h2>
      <p><Abbreviations text={"Estas reglas estiman la probabilidad previa a las pruebas; Wells y Ginebra no excluyen por sí solos el TEP. TVP: trombosis venosa profunda. lpm: latidos por minuto."} /></p>
      <p><Abbreviations text={"Ginebra simplificada: se utilizan 2 puntos para frecuencia cardíaca ≥95 lpm, conforme a la validación publicada. La tabla aportada muestra 1 punto y un intervalo alto de 5–7; aquí se aplica el umbral ≥5 para cubrir todo el rango de la escala validada."} /></p>
      <p><a className="underline" href="https://www.ahajournals.org/doi/10.1161/CIR.0000000000001415" target="_blank" rel="noreferrer"><Abbreviations text={"Guía AHA/ACC multisocietaria 2026 · tabla 3"} /></a></p>
      <p><a className="underline" href="https://www.jthjournal.org/article/S1538-7836%2822%2900862-5/fulltext" target="_blank" rel="noreferrer">Validación prospectiva de Ginebra simplificada · puntuación de frecuencia cardíaca</a></p>
    </aside>
  </main>;
}
