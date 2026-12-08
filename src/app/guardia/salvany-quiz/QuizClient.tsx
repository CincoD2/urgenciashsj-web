'use client';

/* eslint-disable @next/next/no-img-element -- Private images require the anonymous game cookie. */
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { CATEGORIES, PLAYER_COLORS, type OptionKey } from '@/lib/salvany/catalog';
import { QUIZ_SEO_TITLE } from '@/lib/salvany/seo';
import type { Catalog, Player, PublicGame } from '@/lib/salvany/types';
import styles from './quiz.module.css';

const STORAGE_KEY = 'salvany-quiz-game-v1';
const accentStyle = (color: string) => ({ '--accent': color } as CSSProperties);
function remember(id: string | null) { try { if (id) localStorage.setItem(STORAGE_KEY, id); else localStorage.removeItem(STORAGE_KEY); } catch { /* The game also works without local storage. */ } }
async function api(input?: Record<string, unknown>) {
  const response = await fetch('/api/salvany-quiz', input ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input), cache: 'no-store' } : { cache: 'no-store' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'No se ha podido completar la petición.');
  return data;
}

function AreaIcon({ name, className }: { name: string; className?: string }) {
  return <span aria-hidden="true" className={`${styles.areaIcon} ${className || ''}`} style={{ maskImage: `url("${name}")`, WebkitMaskImage: `url("${name}")` }} />;
}

function HexBadge({ category, earned, small = false }: { category: typeof CATEGORIES[number]; earned: boolean; small?: boolean }) {
  return <span className={`${styles.hexBadge} ${small ? styles.smallBadge : ''} ${earned ? styles.earned : ''}`} style={accentStyle(category.color)} aria-label={`${category.name}: ${earned ? 'conseguida' : 'pendiente'}`}>
    <AreaIcon name={category.icon} className={styles.badgeOrgan} />
  </span>;
}

function MedalBoard({ player, preview = false }: { player: Player; preview?: boolean }) {
  const [activeArea, setActiveArea] = useState<typeof CATEGORIES[number] | null>(null);
  const board = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!activeArea) return;
    const dismiss = (event: PointerEvent) => { if (!board.current?.contains(event.target as Node)) setActiveArea(null); };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [activeArea]);
  return <div ref={board} className={styles.medalBoard} aria-label={preview ? 'Explora las seis áreas de Salvany Quiz' : `${player.badges.length} de 6 insignias conseguidas`} onMouseLeave={() => setActiveArea(null)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setActiveArea(null); }} onKeyDown={(event) => { if (event.key === 'Escape') setActiveArea(null); }}>
    <svg viewBox="0 0 400 400" className={styles.orbit} aria-hidden="true"><circle cx="200" cy="200" r="133" /><circle cx="200" cy="200" r="94" /></svg>
    {CATEGORIES.map((category, index) => {
      const angle = (index * 60 - 120) * Math.PI / 180;
      return <div className={styles.orbitBadge} key={category.id} style={{ left: `${50 + Math.cos(angle) * 34}%`, top: `${50 + Math.sin(angle) * 34}%` }}>
        {preview ? <button type="button" className={styles.areaExploreButton} aria-label={`Explorar ${category.name}`} aria-describedby={activeArea?.id === category.id ? 'salvany-area-details' : undefined} onMouseEnter={() => setActiveArea(category)} onFocus={() => setActiveArea(category)} onClick={() => setActiveArea(category)}><HexBadge category={category} earned={false} /></button> : <HexBadge category={category} earned={player.badges.includes(category.id)} />}
      </div>;
    })}
    {preview ? <div className={styles.previewLogo}><Image src="/img/salvany-quiz/salvany-quiz-logo.svg" width={108} height={108} alt="Salvany Quiz" /></div> : <div className={styles.boardCenter} style={accentStyle(player.color)}><span className={styles.eyebrow}>TU RETO</span><strong>{player.badges.length}<span> / 6</span></strong><span>insignias</span></div>}
    {preview && activeArea && <div id="salvany-area-details" role="tooltip" className={styles.areaDetails} style={accentStyle(activeArea.color)}><div className={styles.areaDetailsTitle}><AreaIcon name={activeArea.icon} className={styles.categoryOrgan} /><strong>{activeArea.name}</strong></div><span className={styles.areaDetailsLabel}>TEMÁTICAS DEL ÁREA</span><ul>{activeArea.topics.map((topic) => <li key={topic}>{topic}</li>)}</ul></div>}
  </div>;
}

function nextLabel(game: PublicGame) {
  if (game.mode === 'practice') return 'Siguiente pregunta →';
  if (!game.question?.result?.correct) return game.players.length > 1 ? 'Siguiente equipo →' : 'Volver a tirar →';
  return game.players[game.turn].streak === 6 ? 'Insignia ganada · Volver a tirar →' : 'Seguís jugando · Siguiente pregunta →';
}

function Roulette({ game, busy, onAct, onReveal }: { game: PublicGame; busy: boolean; onAct: (action: string) => Promise<PublicGame | undefined>; onReveal: () => void }) {
  const [rotation, setRotation] = useState(() => game.activeCategory ? -CATEGORIES.findIndex((c) => c.id === game.activeCategory) * 60 : 0);
  const [spinning, setSpinning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const spin = async () => {
    if (busy || spinning || game.question || game.finished) return;
    setSpinning(true);
    const next = await onAct('spin');
    if (!next?.activeCategory || next.finished) { setSpinning(false); return; }
    const index = CATEGORIES.findIndex((c) => c.id === next.activeCategory);
    setRotation((previous) => previous + 360 * 5 + ((-index * 60 - previous % 360 + 360) % 360));
    timer.current = setTimeout(() => { setSpinning(false); }, 2300);
  };
  const player = game.players[game.turn];
  return <div className={styles.roulette}>
    <div className={styles.wheelPointer} aria-hidden="true" />
    <div className={styles.wheelDisc} style={{ transform: `rotate(${rotation}deg)` }} aria-label="Ruleta de las seis áreas">
      <svg viewBox="0 0 240 240" aria-hidden="true">{CATEGORIES.map((category, index) => {
        const start = (index * 60 - 120) * Math.PI / 180;
        const end = start + Math.PI / 3;
        const point = (angle: number) => `${120 + Math.cos(angle) * 116} ${120 + Math.sin(angle) * 116}`;
        return <path key={category.id} d={`M120 120 L${point(start)} A116 116 0 0 1 ${point(end)} Z`} fill={category.color} opacity={player.badges.includes(category.id) ? .08 : .2} stroke="white" strokeWidth="2" />;
      })}</svg>
      {CATEGORIES.map((category, index) => {
        const angle = (index * 60 - 90) * Math.PI / 180;
        return <span key={category.id} className={styles.wheelSymbol} style={{ left: `${50 + Math.cos(angle) * 32}%`, top: `${50 + Math.sin(angle) * 32}%`, color: category.color, opacity: player.badges.includes(category.id) ? .25 : 1 }} title={category.name}><span className={styles.wheelCounterRotation} style={{ transform: `rotate(${-rotation}deg)` }}><AreaIcon name={category.icon} className={styles.wheelOrgan} /></span></span>;
      })}
    </div>
    <span className={styles.wheelHub} aria-hidden="true"><Image src="/img/salvany-quiz/salvany-quiz-logo.svg" width={42} height={42} alt="" /></span>
    {!game.question && <>
      {spinning ? <p className={styles.wheelHint} role="status">Girando…</p> : game.activeCategory ? <div className={styles.wheelResult} style={accentStyle(CATEGORIES.find((c) => c.id === game.activeCategory)!.color)}>
        <p className={styles.eyebrow}>ÁREA SORTEADA</p><strong role="status">{CATEGORIES.find((c) => c.id === game.activeCategory)!.name}</strong>
        <div className={styles.wheelActions}><button className={styles.primary} disabled={busy} onClick={() => void onAct('begin').then((next) => { if (next?.question) onReveal(); })}>Empezar preguntas →</button><button className={styles.secondary} disabled={busy} onClick={() => void spin()}>Volver a tirar ↻</button></div>
      </div> : <><button className={styles.primary} onClick={() => void spin()} disabled={busy}>Tirar de la ruleta ↻</button><p className={styles.wheelHint}>Se sorteará una de vuestras áreas pendientes</p></>}
    </>}
  </div>;
}

export default function QuizClient({ info }: { info?: ReactNode }) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogError, setCatalogError] = useState('');
  const [mode, setMode] = useState<'challenge' | 'practice'>('challenge');
  const [count, setCount] = useState(2);
  const [names, setNames] = useState(['', '', '', '', '', '']);
  const [topics, setTopics] = useState<string[]>([]);
  const [rounds, setRounds] = useState<number | null>(10);
  const [game, setGame] = useState<PublicGame | null>(null);
  const [showQuestion, setShowQuestion] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmNew, setConfirmNew] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [clock, setClock] = useState(0);
  const busyRef = useRef(false);
  const clockOffset = useRef(0);
  const lastTimeoutSync = useRef(0);

  const acceptGame = useCallback((next: PublicGame) => {
    clockOffset.current = next.serverNow - Date.now();
    setClock(next.serverNow);
    setGame(next);
    remember(next.id);
  }, []);
  const loadCatalog = useCallback(async () => {
    setCatalogError('');
    try {
      const data = await api() as Catalog;
      setCatalog(data);
      setTopics(data.categories.flatMap((c) => c.topics.map((t) => t.name)));
      if (!data.total) setCatalogError('Estamos preparando el banco de preguntas. Vuelve a intentarlo más tarde.');
    } catch (e) { setCatalogError(e instanceof Error ? e.message : 'No se ha podido cargar el banco.'); }
  }, []);

  useEffect(() => {
    void loadCatalog();
    let saved: string | null = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch { /* Optional persistence. */ }
    if (saved) void api({ action: 'state', gameId: saved }).then((data: PublicGame) => { acceptGame(data); setShowQuestion(Boolean(data.question)); }).catch(() => { /* Keep saved ID so a temporary outage does not destroy a game. */ });
  }, [acceptGame, loadCatalog]);

  useEffect(() => {
    const update = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  const act = useCallback(async (action: string, extra: Record<string, unknown> = {}) => {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true); setError('');
    try {
      const next = await api({ action, gameId: game?.id, nonce: game?.question?.nonce, ...extra }) as PublicGame;
      if (action === 'end') {
        remember(null);
        setGame(null);
        setShowQuestion(false);
        setConfirmEnd(false);
        setConfirmNew(false);
      } else {
        acceptGame(next);
        if (['create', 'next', 'begin'].includes(action)) setShowQuestion(Boolean(next.question));
      }
      return next;
    } catch (e) { setError(e instanceof Error ? e.message : 'No se ha podido completar la acción.'); }
    finally { busyRef.current = false; setBusy(false); }
  }, [acceptGame, game?.id, game?.question?.nonce]);

  const deadline = game?.question?.deadline;
  const answered = Boolean(game?.question?.result);
  useEffect(() => {
    if (!deadline || answered) return;
    const tick = () => {
      const now = Date.now() + clockOffset.current;
      setClock(now);
      if (now >= deadline && !busyRef.current && Date.now() - lastTimeoutSync.current > 2500) {
        lastTimeoutSync.current = Date.now();
        void act('state');
      }
    };
    const interval = setInterval(tick, 250);
    const visible = () => { tick(); };
    document.addEventListener('visibilitychange', visible);
    return () => { clearInterval(interval); document.removeEventListener('visibilitychange', visible); };
  }, [deadline, answered, act]);

  const remaining = deadline ? Math.max(0, Math.ceil((deadline - clock) / 1000)) : 45;
  const currentPlayer = game?.players[game.turn];
  const toggleTopic = (topic: string) => setTopics((previous) => previous.includes(topic) ? previous.filter((item) => item !== topic) : [...previous, topic]);
  const start = () => void act('create', { mode, names: mode === 'practice' ? [''] : names.slice(0, count), topics, rounds });
  const reset = () => { remember(null); setGame(null); setShowQuestion(false); setConfirmNew(false); setError(''); };
  const toggleFullscreen = async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
    catch { setError('Tu navegador no permite activar la pantalla completa. Puedes seguir jugando en esta ventana.'); }
  };
  const winners = game?.finished ? [...game.players].sort((a, b) => game.mode === 'challenge' ? b.badges.length - a.badges.length : b.correct - a.correct) : [];
  const best = winners[0];
  const tied = best && game ? winners.filter((p) => game.mode === 'challenge' ? p.badges.length === best.badges.length : p.correct === best.correct) : [];

  return <div data-salvany-quiz data-page-title={QUIZ_SEO_TITLE} className={styles.shell}>
    <header className={styles.header}>
      <a href="/guardia" className={styles.back}>← <span>Guardia</span></a>
      <div className={styles.brand}><Image src="/img/salvany-quiz/salvany-quiz-logo.svg" width={48} height={48} alt="" className={styles.brandMark} priority /><div><strong>Salvany <span>Quiz</span></strong><small>SERVICIO DE URGENCIAS</small></div></div>
      <button className={styles.iconButton} onClick={() => void toggleFullscreen()} title={fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'} aria-label={fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}>⛶</button>
    </header>

    {!game ? <div className={styles.setup}>
      <section className={styles.intro}>
        <p className={styles.eyebrow}>SALVANY QUIZ · PREGUNTAS MIR Y TRIVIAL MÉDICO</p>
        <h1>La guardia también<br />tiene sus <em>preguntas.</em></h1>
        <p>Desafíate a ti mismo o a tus compañeros sobre tus conocimientos de medicina.</p>
        <MedalBoard preview player={{ name: '', color: '#286c7b', badges: [], correct: 0, answered: 0, streak: 0 }} />
        <p className={styles.areaExploreHint}>Pasa el ratón o toca cada símbolo para descubrir sus temáticas.</p>
        <div className={styles.introStats}><span><strong>&gt;6000</strong> preguntas MIR</span><span><strong>6</strong> áreas</span><span><strong>2–6</strong> jugadores</span></div>
        <p className={styles.subtle}>Exámenes 2000–2026</p>
      </section>
      <section className={styles.setupCard} aria-labelledby="setup-title">
        <div className={styles.cardHeading}><span className={styles.eyebrow}>PREPARA LA PARTIDA</span><h2 id="setup-title">Selecciona el modo de juego</h2></div>
        <div className={styles.modePicker} role="group" aria-label="Modo de juego">
          <button className={mode === 'challenge' ? styles.activeMode : ''} aria-pressed={mode === 'challenge'} onClick={() => setMode('challenge')}><Image src="/img/salvany-quiz/salvany-quiz-logo.svg" width={38} height={38} alt="" className={styles.modeLogo} /><strong>Salvany Quiz</strong><small>Completa las seis áreas</small></button>
          <button className={mode === 'practice' ? styles.activeMode : ''} aria-pressed={mode === 'practice'} onClick={() => setMode('practice')}><span aria-hidden="true">≋</span><strong>Modo práctica</strong><small>Elige qué repasar</small></button>
        </div>
        <div className={styles.ruleNote}><span aria-hidden="true">✧</span><p>{mode === 'challenge' ? 'Tira de la ruleta y acierta seis preguntas seguidas de la misma área para ganar su insignia. Cada acierto mantiene el turno; un fallo reinicia la racha y pasa al siguiente equipo. Puedes volver a tirar antes de empezar las preguntas.' : rounds === null ? 'Preguntas sin límite, al azar entre las especialidades elegidas. Continúa hasta que decidas terminar la partida.' : `${rounds} preguntas, al azar entre las especialidades elegidas. Cada acierto suma un punto.`} <strong>El cronómetro de 45 s es opcional.</strong></p></div>
        {mode === 'challenge' ? <><div className={styles.settingLabel}><label htmlFor="player-count">Equipos</label><span>Un dispositivo, todos los turnos</span></div>
        <div className={styles.countPicker} id="player-count" role="group" aria-label="Número de equipos">{[2, 3, 4, 5, 6].map((n) => <button key={n} aria-pressed={count === n} className={count === n ? styles.selectedCount : ''} onClick={() => setCount(n)}>{n}</button>)}</div></> : <div className={styles.settingLabel}><strong>Práctica individual</strong><span>1 jugador</span></div>}
        {mode === 'challenge' && <div className={styles.names}>{names.slice(0, count).map((name, index) => <label key={index} style={accentStyle(PLAYER_COLORS[index])}><span className={styles.playerDot}>{index + 1}</span><input aria-label={`Nombre del equipo ${index + 1}`} maxLength={32} placeholder={`Equipo ${index + 1}`} value={name} onChange={(event) => setNames((previous) => previous.map((item, i) => i === index ? event.target.value : item))} /></label>)}</div>}
        {mode === 'practice' && <>
          <div className={styles.settingLabel}><span id="practice-rounds-label" className={styles.roundsLabel}>Número de preguntas</span></div>
          <div className={`${styles.countPicker} ${styles.roundsPicker}`} role="group" aria-labelledby="practice-rounds-label">{[10, 20, 50, null].map((n) => <button key={n ?? 'infinite'} type="button" aria-pressed={rounds === n} aria-label={n === null ? 'Sin límite de preguntas' : `${n} preguntas`} className={rounds === n ? styles.selectedCount : ''} onClick={() => setRounds(n)}>{n ?? '∞'}</button>)}</div>
          <div className={styles.settingLabel}><strong>Temáticas</strong><button className={styles.textButton} onClick={() => setTopics(topics.length ? [] : (catalog?.categories.flatMap((c) => c.topics.map((t) => t.name)) || []))}>{topics.length ? 'Quitar todas' : 'Seleccionar todas'}</button></div>
          <div className={styles.topicList}>{CATEGORIES.map((category) => {
            const available = catalog?.categories.find((c) => c.id === category.id)?.topics || [];
            const allSelected = available.length > 0 && available.every((t) => topics.includes(t.name));
            return <details key={category.id}><summary><span style={{ color: category.color }}><AreaIcon name={category.icon} className={styles.categoryOrgan} /></span>{category.short}<small>{available.filter((t) => topics.includes(t.name)).length}/{available.length}</small></summary><div><label className={styles.topicCheck}><input type="checkbox" checked={allSelected} disabled={!available.length} onChange={() => setTopics((previous) => allSelected ? previous.filter((topic) => !available.some((t) => t.name === topic)) : [...new Set([...previous, ...available.map((t) => t.name)])])} /><strong>Toda el área</strong></label>{available.map((topic) => <label key={topic.name} className={styles.topicCheck}><input type="checkbox" checked={topics.includes(topic.name)} onChange={() => toggleTopic(topic.name)} /><span>{topic.name}</span><small>{topic.count}</small></label>)}</div></details>;
          })}</div>
        </>}
        {catalogError && <div className={styles.error} role="alert">{catalogError}<button onClick={() => void loadCatalog()}>Reintentar</button></div>}
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button className={styles.primary} onClick={start} disabled={busy || !catalog?.total || Boolean(catalogError) || (mode === 'practice' && !topics.length)}>{busy ? 'Preparando partida…' : 'Empezar partida'} <span aria-hidden="true">→</span></button>
      </section>
    </div> : <div className={styles.gameLayout}>
      <aside className={styles.scoreboard} aria-label="Marcador">
        <div className={styles.scoreTitle}><span className={styles.eyebrow}>LA PARTIDA</span><span>{game.mode === 'challenge' ? 'Seis insignias' : 'Práctica MIR'}</span></div>
        <div className={styles.playerList}>{game.players.map((player, index) => <div key={index} className={`${styles.playerCard} ${game.mode === 'challenge' && game.turn === index && !game.finished ? styles.currentPlayer : ''}`} style={accentStyle(player.color)}>
          <div className={styles.playerLine}>{game.mode === 'challenge' ? <><span className={styles.playerDot}>{index + 1}</span><strong>{player.name}</strong>{game.turn === index && !game.finished && <small>SU TURNO</small>}</> : <strong>Tu progreso</strong>}</div>
          {game.mode === 'challenge' ? <div className={styles.miniBadges}>{CATEGORIES.map((c) => <HexBadge key={c.id} category={c} earned={player.badges.includes(c.id)} small />)}</div> : <div className={styles.practicePoints}><strong>{player.correct}</strong> puntos <span>{player.answered}/{game.rounds ?? '∞'}</span></div>}
          <p>{player.correct} aciertos · {player.answered} respondidas</p>
        </div>)}</div>
        <button className={styles.secondary} onClick={() => setConfirmNew(true)}>Nueva partida</button>
        {!game.finished && <button className={styles.endButton} onClick={() => setConfirmEnd(true)}>Terminar partida</button>}
      </aside>
      <section className={styles.arena}>
        {game.finished ? <>
          <span className={styles.eyebrow}>{game.endedEarly ? 'PARTIDA FINALIZADA' : 'RETO COMPLETADO'}</span><h1>{game.endedEarly ? 'Partida terminada' : game.players.length === 1 ? '¡Buen trabajo!' : tied.length > 1 ? '¡Tenemos empate!' : `¡Gana ${best?.name}!`}</h1>
          <p>{game.endedEarly ? 'Este es el marcador al cerrar la partida. El historial de preguntas se conserva.' : game.mode === 'challenge' ? 'Las seis áreas, conquistadas.' : `${game.rounds} preguntas. Así ha quedado el marcador.`}</p>
          {game.mode === 'challenge' && best && !game.endedEarly ? <MedalBoard player={best} /> : <div className={styles.finalScores}>{winners.map((player, index) => <div key={player.name + index} style={accentStyle(player.color)}>{game.mode === 'challenge' && <span>{index + 1}</span>}<strong>{game.mode === 'practice' ? 'Tu resultado' : player.name}</strong><b>{game.mode === 'challenge' ? player.badges.length : player.correct} <small>{game.mode === 'challenge' ? 'insignias' : 'puntos'}</small></b></div>)}</div>}
          {game.question && <button className={styles.textButton} onClick={() => setShowQuestion(true)}>Ver última respuesta</button>}
          <button className={styles.primary} onClick={() => setConfirmNew(true)}>Volver a jugar →</button>
        </> : currentPlayer && <>
          {game.mode === 'challenge' ? <><p className={styles.eyebrow}>EL TURNO ES DE</p><h1 style={{ color: currentPlayer.color }}>{currentPlayer.name}</h1></> : <><p className={styles.eyebrow}>REPASA A TU RITMO</p><h1>Modo práctica</h1></>}
          <p>{game.mode === 'challenge' ? 'Seis aciertos seguidos en un área para conseguir su insignia.' : `Pregunta ${currentPlayer.answered + (game.question?.result ? 0 : 1)}${game.rounds === null ? ' · Sin límite' : ` de ${game.rounds}`} · Cada acierto cuenta.`}</p>
          {game.mode === 'challenge' ? <><Roulette game={game} busy={busy} onAct={act} onReveal={() => setShowQuestion(true)} />{game.question && game.activeCategory && <div className={styles.streakPanel}><strong>{CATEGORIES.find((c) => c.id === game.activeCategory)?.short}</strong><span>{currentPlayer.streak}/6 aciertos consecutivos</span><div className={styles.streakTrack} role="progressbar" aria-label="Racha para la insignia" aria-valuenow={currentPlayer.streak} aria-valuemin={0} aria-valuemax={6}>{[1, 2, 3, 4, 5, 6].map((n) => <i key={n} className={n <= currentPlayer.streak ? styles.streakDone : ''} />)}</div></div>}</> : <div className={styles.practiceHero}><strong>{currentPlayer.correct}</strong><span>aciertos de {currentPlayer.answered} preguntas respondidas</span></div>}
          {game.question?.result ? <button className={styles.primary} disabled={busy} onClick={() => void act('next')}>{busy ? 'Preparando…' : nextLabel(game)}</button> : game.question ? <button className={styles.primary} onClick={() => setShowQuestion(true)}>Abrir pregunta {deadline && !answered ? `· ${remaining} s` : '→'}</button> : null}
        </>}
        <div className={styles.legend}>{CATEGORIES.map((c) => <span key={c.id}><span style={{ color: c.color }}><AreaIcon name={c.icon} className={styles.categoryOrgan} /></span>{c.short}</span>)}</div>
        {error && !showQuestion && <p className={styles.error} role="alert">{error}</p>}
      </section>
    </div>}
    {!game && info}
    <footer className={styles.footer}><span>Salvany Quiz · Preguntas MIR</span><span>Aprender también forma parte de la guardia.</span></footer>

    {game?.question && currentPlayer && <QuestionDialog key={game.question.nonce} game={game} player={currentPlayer} open={showQuestion} busy={busy} error={error} remaining={remaining} onClose={() => setShowQuestion(false)} onAct={act} />}
    <EndDialog open={confirmEnd} busy={busy} error={error} onCancel={() => setConfirmEnd(false)} onConfirm={() => void act('end')} />
    <ConfirmDialog open={confirmNew} onCancel={() => setConfirmNew(false)} onConfirm={reset} finished={Boolean(game?.finished)} />
  </div>;
}

function QuestionDialog({ game, player, open, busy, error, remaining, onClose, onAct }: { game: PublicGame; player: Player; open: boolean; busy: boolean; error: string; remaining: number; onClose: () => void; onAct: (action: string, extra?: Record<string, unknown>) => Promise<PublicGame | undefined> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<OptionKey | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  const q = game.question!;
  const category = CATEGORIES.find((c) => c.id === q.category)!;
  const result = q.result;
  const timeExpired = q.deadline !== null && remaining <= 0;
  useEffect(() => { if (open && !dialog.current?.open) dialog.current?.showModal(); else if (!open && dialog.current?.open) dialog.current?.close(); }, [open]);
  const next = () => { if (game.finished) onClose(); else void onAct('next'); };
  return <dialog ref={dialog} className={styles.questionDialog} aria-labelledby="question-title" onCancel={(event) => { event.preventDefault(); if (zoom) setZoom(null); else onClose(); }}>
    <div className={styles.questionTop} style={accentStyle(player.color)}>
      <div className={styles.questionTeam}>
        {game.mode === 'challenge' ? <><span className={styles.questionTeamNumber} aria-hidden="true">{game.turn + 1}</span><div><span>{`${result ? 'RESPUESTA' : 'TURNO'} DEL EQUIPO ${game.turn + 1}`}</span><strong>{player.name}</strong></div></> : <div><span>PRÁCTICA INDIVIDUAL{game.rounds === null ? ' · SIN LÍMITE' : ''}</span><strong>Pregunta {game.questionCount}{game.rounds !== null ? ` de ${game.rounds}` : ''}</strong></div>}
      </div>
      {game.mode === 'challenge' && <div className={styles.questionStreak} aria-label={`Racha actual: ${player.streak} de 6 aciertos consecutivos`}>
        <span>RACHA ACTUAL</span><strong>{player.streak}<small> / 6</small></strong>
        <div className={styles.questionStreakSteps} aria-hidden="true">{[1, 2, 3, 4, 5, 6].map((n) => <i key={n} className={n <= player.streak ? styles.questionStreakEarned : ''} />)}</div>
        <small>aciertos consecutivos</small>
      </div>}
      <button className={styles.closeButton} aria-label="Ver marcador" title="Ver marcador (el cronómetro sigue activo)" onClick={onClose}>×</button>
    </div>
    <div className={styles.questionBody}>
      <div className={styles.questionContext}>
        <div className={styles.questionArea} style={accentStyle(category.color)}><AreaIcon name={category.icon} className={styles.categoryOrgan} /><div><strong>{category.name}</strong><span>{q.topic}</span></div></div>
        <span className={styles.questionMeta}>MIR {q.year}{q.number ? ` · Pregunta ${q.number}` : ''}</span>
      </div>
      <h2 id="question-title" className={styles.questionPrompt}>{q.prompt}</h2>
      {q.images.length > 0 && <div className={styles.questionImages}>{q.images.map((src, index) => <button key={src} onClick={() => setZoom(src)} aria-label={`Ampliar imagen ${index + 1}`}><img src={src} alt={`Imagen ${index + 1} de la pregunta MIR`} onError={(event) => { event.currentTarget.alt = 'No se ha podido cargar la imagen. Reintenta abrir la pregunta.'; }} /><span>Ampliar imagen {q.images.length > 1 ? index + 1 : ''} ↗</span></button>)}</div>}
      <fieldset className={styles.options} disabled={busy || Boolean(result) || timeExpired}><legend className={styles.srOnly}>Elige una respuesta</legend>{q.options.map((option) => {
        const isCorrect = result?.correctOption === option.key;
        const isWrong = result && result.selected === option.key && !isCorrect;
        return <label key={option.key} className={`${styles.option} ${selected === option.key && !result ? styles.chosenOption : ''} ${isCorrect ? styles.correctOption : ''} ${isWrong ? styles.wrongOption : ''}`}><input type="radio" name={`answer-${q.nonce}`} value={option.key} checked={(result ? result.selected : selected) === option.key} onChange={() => setSelected(option.key)} /><span className={styles.optionLetter}>{option.key}</span><span>{option.text}</span>{isCorrect && <b aria-label="Respuesta correcta">✓</b>}{isWrong && <b aria-label="Respuesta incorrecta">×</b>}</label>;
      })}</fieldset>
      {result && <div className={`${styles.result} ${result.correct ? styles.successResult : styles.failResult}`} role="status"><strong>{result.correct ? (game.mode === 'challenge' ? player.streak === 6 ? '¡Seis seguidas! Insignia conseguida.' : `¡Correcto! ${player.streak}/6 para la insignia.` : '¡Correcto! Un punto más.') : result.timedOut ? 'Se acabó el tiempo.' : 'Esta vez no ha sido.'}</strong><p>{!result.correct && <>La respuesta correcta es la <b>{result.correctOption}</b>. </>}{game.finished ? 'La partida ha terminado.' : game.mode === 'practice' ? 'Vamos a por la siguiente.' : result.correct ? 'Conserváis el turno.' : game.players.length > 1 ? 'Racha reiniciada. Le toca al siguiente equipo.' : 'Racha reiniciada. Vuelve a tirar de la ruleta.'}</p><small>Respuesta oficial del examen MIR {q.year}.</small></div>}
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
    <div className={styles.questionBottom}>
      {!result ? <><div className={styles.timerArea}>{q.deadline === null ? <button className={styles.timerButton} disabled={busy} onClick={() => void onAct('timer')}><span aria-hidden="true">◷</span> Iniciar cuenta atrás <b>45 s</b></button> : <div className={`${styles.timerDisplay} ${remaining <= 10 ? styles.urgentTimer : ''}`} role="timer" aria-label={`Quedan ${remaining} segundos`}><span aria-hidden="true">◷</span><strong>{String(Math.floor(remaining / 60)).padStart(2, '0')}:{String(remaining % 60).padStart(2, '0')}</strong><span>{timeExpired ? 'Comprobando…' : 'para responder'}</span><progress max={45} value={remaining} aria-label="Tiempo restante" /></div>}{q.deadline === null && <small>Opcional. Primero podéis leer la pregunta.</small>}</div><button className={styles.primary} disabled={!selected || busy || timeExpired} onClick={() => void onAct('answer', { selected })}>{busy ? 'Comprobando…' : 'Confirmar respuesta →'}</button></> : <><button className={styles.textButton} onClick={onClose}>Ver marcador</button><button className={styles.primary} disabled={busy} onClick={next}>{busy ? 'Preparando…' : game.finished ? 'Ver resultado →' : nextLabel(game)}</button></>}
    </div>
    {zoom && <div className={styles.imageZoom} role="region" aria-label="Imagen ampliada"><button className={styles.secondary} onClick={() => setZoom(null)}>Cerrar imagen ×</button><img src={zoom} alt="Imagen de la pregunta ampliada" /></div>}
  </dialog>;
}

function ConfirmDialog({ open, onCancel, onConfirm, finished }: { open: boolean; onCancel: () => void; onConfirm: () => void; finished: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open) ref.current?.showModal(); else ref.current?.close(); }, [open]);
  return <dialog ref={ref} className={styles.confirmDialog} aria-labelledby="confirm-title" onCancel={onCancel}><h2 id="confirm-title">¿Preparamos otra partida?</h2><p>{finished ? 'Podéis cambiar el modo, las temáticas y los jugadores.' : 'Se cerrará la partida actual. El historial de preguntas se conservará en este navegador.'}</p><div><button className={styles.secondary} onClick={onCancel}>Volver</button><button className={styles.primary} onClick={onConfirm}>Nueva partida →</button></div></dialog>;
}

function EndDialog({ open, busy, error, onCancel, onConfirm }: { open: boolean; busy: boolean; error: string; onCancel: () => void; onConfirm: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open) ref.current?.showModal(); else ref.current?.close(); }, [open]);
  return <dialog ref={ref} className={styles.confirmDialog} aria-labelledby="end-title" onCancel={(event) => { if (busy) event.preventDefault(); else onCancel(); }}><h2 id="end-title">¿Terminar la partida?</h2><p>No hace falta completar todas las insignias. Se cerrará la partida y volverás a la pantalla principal de Salvany Quiz. El historial de preguntas se conservará.</p>{error && <p className={styles.error} role="alert">{error}</p>}<div><button className={styles.secondary} disabled={busy} onClick={onCancel}>Seguir jugando</button><button className={styles.primary} disabled={busy} onClick={onConfirm}>{busy ? 'Terminando…' : 'Terminar partida'}</button></div></dialog>;
}
