'use client';

import { useId, useState, type ReactNode } from 'react';
import InformeCopiable from '@/components/InformeCopiable';
import styles from './Tam.module.css';

const formato = (valor: number) => valor.toLocaleString('es-ES', { maximumFractionDigits: 2 });

const referencias = [
  <div key="pam"><h3>Presión arterial en el trauma</h3>          <dl className={styles.scenarios}>
            <div><dt>Hemorragia incontrolada · shock III–IV</dt><dd>PAS <strong>80–90 mmHg</strong> · PAM <strong>50–60 mmHg</strong>.</dd></div>
            <div><dt>Hemorragia externa controlada · shock II–IV</dt><dd>Valorar respuesta a líquidos (hasta 2 L o PAS de 80 mmHg). Si es inadecuada: PAS <strong>80–90</strong> y PAM <strong>50–60 mmHg</strong>.</dd></div>
            <div><dt>Sospecha de TCE</dt><dd>PAS <strong>≥90 mmHg</strong>. ATLS 10.ª ed.: <strong>≥100</strong> entre 50–69 años y <strong>≥110 mmHg</strong> entre 15–49 años o &gt;69 años.</dd></div>
            <div><dt>Lesión medular</dt><dd>Considerar PAM <strong>85–90 mmHg</strong>.</dd></div>
          </dl></div>,
  <div key="pulso"><h3>Presión de pulso estrecha</h3><span className={styles.threshold}>&lt;40 / &lt;30 mmHg</span>          <p>Señal de hemorragia clase II de ATLS. En estudios retrospectivos, asociada de forma independiente con transfusión, toracotomía de reanimación y cirugía de emergencia.</p>
</div>,
  <div key="shock">
    <h3>Índice de shock <span className={styles.threshold}>&gt;0,8</span></h3>
    <p>Predice hipovolemia aguda; marcador de gravedad de la lesión y mortalidad. Asociado a hipotensión postintubación. Desde 0,8: mayor riesgo de transfusión masiva.</p>
    <strong>Umbrales según la edad</strong>
    <div className={styles.ages}><span>0–6 años <b>&gt;1,2</b></span><span>7–17 años <b>&gt;0,9</b></span><span>&gt;65 años <b>&gt;1</b></span></div>
  </div>,
  <div key="modificado"><h3>Shock modificado <span className={styles.threshold}>&gt;1,4</span></h3><p>Indica shock.</p></div>,
  <div key="inverso"><h3>Shock inverso <span className={styles.threshold}>&lt;1</span></h3><p>Indica shock.</p></div>,
  <div key="diastolico"><h3>Índice diastólico · sin corte fijo</h3><p>Valor dinámico: el aumento durante la asistencia indica sufrimiento miocárdico.</p></div>,
];

function ReferenciaResultado({ nombre, children }: { nombre: string; children: ReactNode }) {
  const [abierta, setAbierta] = useState(false);
  const id = useId();
  return (
    <div className={styles.info}>
      <button
        type="button"
        className={styles.infoButton}
        aria-label={`Valores de referencia de ${nombre}`}
        aria-expanded={abierta}
        aria-controls={id}
        onPointerEnter={(event) => { if (event.pointerType === 'mouse') setAbierta(true); }}
        onPointerLeave={(event) => { if (event.pointerType === 'mouse') setAbierta(false); }}
        onFocus={(event) => { if (event.currentTarget.matches(':focus-visible')) setAbierta(true); }}
        onBlur={() => setAbierta(false)}
        onKeyDown={(event) => { if (event.key === 'Escape') setAbierta(false); }}
        onClick={(event) => {
          // Ratón: solo hover. Teclado y pantallas táctiles: permitir pulsación.
          if (event.detail === 0 || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
            setAbierta((actual) => !actual);
          }
        }}
      ><span aria-hidden="true">i</span></button>
      <div id={id} hidden={!abierta} className={styles.referenceContent}>{children}</div>
    </div>
  );
}

export default function Tam() {
  const [tas, setTas] = useState('120');
  const [tad, setTad] = useState('80');
  const [fc, setFc] = useState('80');
  const pas = Number(tas);
  const pad = Number(tad);
  const frecuencia = Number(fc);
  const error = [tas, tad, fc].some((valor) => valor !== '' && (!Number.isFinite(Number(valor)) || Number(valor) <= 0))
    ? 'Introduce valores numéricos mayores que cero.'
    : (tas !== '' && (pas < 50 || pas > 250)) || (tad !== '' && (pad < 30 || pad > 150)) || (fc !== '' && (frecuencia < 25 || frecuencia > 280))
      ? 'Revisa los rangos: PAS 50–250 mmHg, PAD 30–150 mmHg y FC 25–280 lpm.'
    : tas !== '' && tad !== '' && pad > pas
      ? 'La presión diastólica no puede superar la sistólica. Revisa los valores.'
      : null;
  function cambiarValor(id: string, valor: string) {
    const establecer = id === 'pas' ? setTas : id === 'pad' ? setTad : setFc;
    if (valor === '') { establecer(''); return; }
    const numero = Number(valor);
    if (!Number.isFinite(numero)) return;
    const minimo = id === 'pas' ? 50 : id === 'pad' ? 30 : 25;
    const maximo = id === 'pas' ? 250 : id === 'pad' ? Math.min(150, tas === '' ? 150 : Math.max(50, pas)) : 280;
    const limitado = Math.min(maximo, Math.max(minimo, numero));
    establecer(String(limitado));
    // Al bajar la sistólica, ajustar también la diastólica para mantener PAD ≤ PAS.
    if (id === 'pas' && tad !== '' && pad > Math.max(50, limitado)) {
      setTad(String(Math.max(50, limitado)));
    }
  }
  const presionesValidas = !error && tas !== '' && tad !== '';
  const pam = (pas + 2 * pad) / 3;
  const resultados = presionesValidas ? [
    { nombre: 'Presión arterial media (PAM)', valor: pam, unidad: 'mmHg', formula: 'PAD + (PAS − PAD) / 3 = (PAS + 2 × PAD) / 3', estado: '', aviso: '' },
    { nombre: 'Presión de pulso', valor: pas - pad, unidad: 'mmHg', formula: 'PAS − PAD', estado: pas - pad < 30 ? 'rojo' : pas - pad < 40 ? 'amarillo' : '', aviso: pas - pad < 30 ? 'Presión de pulso estrecha: <30 mmHg' : pas - pad < 40 ? 'Presión de pulso estrecha: <40 mmHg' : '' },
    ...(fc !== '' ? [
      { nombre: 'Índice de shock (IS)', valor: frecuencia / pas, unidad: '', formula: 'FC / PAS', estado: frecuencia / pas > 0.8 ? 'rojo' : frecuencia / pas >= 0.8 ? 'amarillo' : '', aviso: frecuencia / pas > 0.8 ? 'Supera el corte general de 0,8. Consultar umbrales por edad en ⓘ.' : frecuencia / pas >= 0.8 ? 'Desde 0,8: mayor riesgo de transfusión masiva.' : '' },
      { nombre: 'Índice de shock modificado', valor: frecuencia / pam, unidad: '', formula: 'FC / PAM', estado: frecuencia / pam > 1.4 ? 'rojo' : '', aviso: frecuencia / pam > 1.4 ? 'Índice >1,4: indica shock.' : '' },
      { nombre: 'Índice de shock inverso (reversed shock index)', valor: pas / frecuencia, unidad: '', formula: 'PAS / FC', estado: pas / frecuencia < 1 ? 'rojo' : '', aviso: pas / frecuencia < 1 ? 'Índice <1: indica shock.' : '' },
      { nombre: 'Índice diastólico', valor: frecuencia / pad, unidad: '', formula: 'FC / PAD', estado: '', aviso: '' },
    ] : []),
  ] : [];
  const textoInforme = resultados.length ? `Presión arterial media e índices\n- PAS: ${tas} mmHg\n- PAD: ${tad} mmHg${fc !== '' ? `\n- FC: ${fc} lpm` : ''}\n\n${resultados.map(({ nombre, valor, unidad }) => `${nombre}: ${formato(valor)}${unidad ? ` ${unidad}` : ''}`).join('\n')}` : null;

  return (
    <main className="escala-wrapper space-y-6" style={{ padding: 24 }}>
      <h1 className="text-2xl font-semibold">Presión arterial media e índices</h1>
      <p className="text-sm text-slate-600">Calcula la PAM y la presión de pulso con las presiones arteriales. Añade la frecuencia cardíaca para obtener los cuatro índices.</p>
      <div className={`inputs-grid ${styles.inputs}`}>
        {[
          { id: 'fc', nombre: 'Frecuencia cardíaca (FC)', unidad: 'lpm', valor: fc, min: 25, max: 280, step: 1 },
          { id: 'pas', nombre: 'Presión arterial sistólica (PAS)', unidad: 'mmHg', valor: tas, min: 50, max: 250, step: 5 },
          { id: 'pad', nombre: 'Presión arterial diastólica (PAD)', unidad: 'mmHg', valor: tad, min: 30, max: Math.min(150, tas === '' ? 150 : Math.max(50, pas)), step: 5 },
        ].map(({ id, nombre, unidad, valor, min, max, step }) => (
          <div className="input-group" key={id}>
            <label htmlFor={id}>{nombre}</label>
            <div className="input-con-unidad">
              <input id={id} type="number" min={min} max={max} step={step} value={valor} onChange={(e) => cambiarValor(id, e.target.value)} onBlur={(e) => cambiarValor(id, e.target.value)} />
              <span className="input-unidad">{unidad}</span>
            </div>
          </div>
        ))}
      </div>
      <button className="reset-btn" onClick={() => { setTas('120'); setTad('80'); setFc('80'); }}>Borrar datos</button>
      {error && <div className="resultado rojo" role="alert">{error}</div>}
      {resultados.length > 0 && (
        <section aria-label="Resultados" aria-live="polite" className={styles.results}>
          {resultados.map(({ nombre, valor, unidad, formula, estado, aviso }, index) => (
            <div className={`${styles.result} ${estado ? styles[estado] : ''}`} key={nombre}>
              <ReferenciaResultado nombre={nombre}>{referencias[index]}</ReferenciaResultado>
              <h2>{nombre}</h2>
              <div className={styles.value}>{formato(valor)} <span>{unidad}</span></div>
              <p>{formula}</p>
              {aviso && <p className={styles.alerta}>{aviso}</p>}
            </div>
          ))}
        </section>
      )}
      {textoInforme && <InformeCopiable texto={textoInforme} />}
    </main>
  );
}
