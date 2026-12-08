import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const alt = 'Salvany Quiz: preguntas MIR y trivial médico online. Más de 6.000 preguntas, práctica individual y juego por equipos.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage() {
  const logo = await readFile(path.join(process.cwd(), 'public/img/salvany-quiz/salvany-quiz-logo.svg'));
  return new ImageResponse(<div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '56px 70px', background: '#edf5f2', color: '#1f4c57' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}><img src={`data:image/svg+xml;base64,${logo.toString('base64')}`} width={90} height={90} alt="" /><div style={{ display: 'flex', flexDirection: 'column' }}><span style={{ fontSize: 36, fontWeight: 700 }}>Salvany Quiz</span><span style={{ fontSize: 18, color: '#6f8e83', marginTop: 6 }}>urgenciashsj.es</span></div></div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}><span style={{ fontSize: 22, color: '#538f78', letterSpacing: 3 }}>TRIVIAL MÉDICO ONLINE</span><span style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.12 }}>Preguntas MIR.</span><span style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.12 }}>Medicina en juego.</span></div>
    <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #cbded4', paddingTop: 24, fontSize: 23 }}><span>Más de 6.000 preguntas · 2000–2026</span><span>Práctica individual · 2–6 equipos</span></div>
  </div>, { ...size });
}
