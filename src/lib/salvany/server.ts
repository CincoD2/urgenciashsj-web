import 'server-only';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { Prisma, type QuizQuestion } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { CATEGORIES, OPTION_KEYS, type CategoryId, type OptionKey } from './catalog';
import { advanceTurn, eligibleCategories, endGame, newGame, settleAnswer, TIMER_MS } from './rules';
import type { Catalog, GameState, PublicGame, QuestionPayload } from './types';

type Tx = Prisma.TransactionClient;
export const QUIZ_COOKIE = 'salvany_visitor';
export const cookieOptions = { httpOnly: true, sameSite: 'strict' as const, secure: process.env.NODE_ENV === 'production', path: '/api/salvany-quiz', maxAge: 365 * 86400 };
export class QuizError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
export function visitorIdentity(cookie?: string) {
  const token = cookie && /^[a-f0-9]{64}$/.test(cookie) ? cookie : randomBytes(32).toString('hex');
  return { token, id: createHash('sha256').update(token).digest('hex') };
}

export async function catalog(): Promise<Catalog> {
  const groups = await prisma.quizQuestion.groupBy({ by: ['category', 'topic'], where: { enabled: true }, _count: { _all: true } });
  const categories = CATEGORIES.map((category) => {
    const topics = groups.filter((group) => group.category === category.id).map((group) => ({ name: group.topic, count: group._count._all })).sort((a, b) => a.name.localeCompare(b.name, 'es'));
    return { id: category.id, count: topics.reduce((sum, t) => sum + t.count, 0), topics };
  });
  return { categories, total: categories.reduce((sum, c) => sum + c.count, 0) };
}

// Shared PostgreSQL counters also work across serverless instances. No question lists are exposed.
export async function limitRequest(request: Request, issuing: boolean) {
  const ip = request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()
    || request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const now = Date.now();
  const limits = [{ scope: 'minute', ms: 60_000, max: 120 }, ...(issuing ? [{ scope: 'day', ms: 86400_000, max: 2400 }] : [])];
  for (const limit of limits) {
    const window = Math.floor(now / limit.ms);
    const id = createHash('sha256').update(`${limit.scope}:${ip}:${window}`).digest('hex');
    const bucket = await prisma.quizRateBucket.upsert({ where: { id }, create: { id, expiresAt: new Date((window + 1) * limit.ms) }, update: { count: { increment: 1 } } });
    if (bucket.count > limit.max) throw new QuizError('Se han hecho demasiadas peticiones. Espera un momento antes de continuar.', 429);
  }
  if (randomInt(100) === 0) await prisma.quizRateBucket.deleteMany({ where: { expiresAt: { lt: new Date(now) } } });
}

function payload(question: QuizQuestion) { return question.payload as unknown as QuestionPayload; }

async function publicGame(tx: Tx, id: string, state: GameState, question?: QuizQuestion | null): Promise<PublicGame> {
  const pending = state.pending;
  const q = question ?? (pending ? await tx.quizQuestion.findUnique({ where: { id: pending.questionId } }) : null);
  const data = q ? payload(q) : null;
  return {
    id, version: state.version, endedEarly: state.endedEarly, activeCategory: state.activeCategory, mode: state.mode, players: state.players, topics: state.topics, categories: state.categories,
    rounds: state.rounds, turn: state.turn, finished: state.finished, questionCount: state.players.reduce((sum, p) => sum + p.answered, 0) + (state.pending && !state.pending.answered ? 1 : 0), serverNow: Date.now(),
    question: pending && q && data ? {
      nonce: pending.nonce, category: q.category as CategoryId, topic: q.topic, year: q.year, number: q.number,
      prompt: data.prompt, options: data.options,
      images: data.images.map((imageId) => `/api/salvany-quiz/image/${imageId}?game=${encodeURIComponent(id)}`),
      deadline: pending.deadline,
      result: pending.answered ? { correct: pending.correct, correctOption: data.correct, selected: pending.selected, timedOut: pending.timedOut } : null,
    } : null,
  };
}

async function issueQuestion(tx: Tx, visitorId: string, state: GameState) {
  if (state.finished) throw new QuizError('La partida ha terminado.');
  if (state.pending && !state.pending.answered) return;
  if (state.mode === 'challenge' && !state.activeCategory) throw new QuizError('Tira de la ruleta para sortear un área.', 409);
  const categories = state.mode === 'challenge' ? [state.activeCategory!] : eligibleCategories(state);
  const topicFilter = state.mode === 'practice' ? Prisma.sql`AND q.topic IN (${Prisma.join(state.topics)})` : Prisma.empty;
  const exclusion = state.issued.length ? Prisma.sql`AND q.id NOT IN (${Prisma.join(state.issued)})` : Prisma.empty;
  const select = (exclude: Prisma.Sql) => tx.$queryRaw<{ id: string }[]>(Prisma.sql`
    SELECT q.id FROM "QuizQuestion" q
    LEFT JOIN "QuizHistory" h ON h."questionId" = q.id AND h."visitorId" = ${visitorId}
    WHERE q.enabled = true AND q.category IN (${Prisma.join(categories)}) ${topicFilter} ${exclude}
    ORDER BY COALESCE(h.views, 0) ASC, RANDOM() LIMIT 1
  `);
  let candidates = await select(exclusion);
  if (!candidates.length && state.issued.length) candidates = await select(Prisma.empty);
  if (!candidates.length) throw new QuizError('No hay preguntas disponibles para esta selección.', 409);
  const questionId = candidates[0].id;
  await tx.quizHistory.upsert({ where: { visitorId_questionId: { visitorId, questionId } }, create: { visitorId, questionId, views: 1 }, update: { views: { increment: 1 }, lastSeenAt: new Date() } });
  if (!state.issued.includes(questionId)) state.issued.push(questionId);
  state.pending = { questionId, nonce: randomBytes(16).toString('hex'), deadline: null, answered: false, selected: null, correct: false, timedOut: false };
}

export async function play(visitorId: string, input: Record<string, unknown>): Promise<PublicGame> {
  return prisma.$transaction(async (tx) => {
    await tx.quizVisitor.upsert({ where: { id: visitorId }, create: { id: visitorId }, update: {} });
    // Serialize all games for this anonymous browser, including question-history updates.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${visitorId}))`;
    if (input.action === 'create') {
      if (input.mode !== 'challenge' && input.mode !== 'practice') throw new QuizError('Modo de juego no válido.');
      if (!Array.isArray(input.names) || input.names.length < 1 || input.names.length > 6 || input.names.some((name) => typeof name !== 'string' || name.length > 32)) throw new QuizError('Indica nombres válidos de hasta 32 caracteres.');
      if (input.mode === 'challenge' && input.names.length < 2) throw new QuizError('El modo juego requiere entre 2 y 6 jugadores.');
      if (input.mode === 'practice' && input.names.length !== 1) throw new QuizError('El modo práctica es individual.');
      const available = await tx.quizQuestion.groupBy({ by: ['topic', 'category'], where: { enabled: true } });
      if (!available.length) throw new QuizError('El banco de preguntas todavía no está disponible.', 503);
      const allTopics = new Set(available.map((q) => q.topic));
      const topics = input.mode === 'practice' && Array.isArray(input.topics) ? [...new Set(input.topics.filter((topic): topic is string => typeof topic === 'string' && allTopics.has(topic)))] : [];
      if (input.mode === 'practice' && !topics.length) throw new QuizError('Selecciona al menos una especialidad.');
      const state = newGame({ mode: input.mode, names: input.names as string[], topics, rounds: input.mode === 'practice' && input.rounds === null ? null : [10, 20, 50].includes(Number(input.rounds)) ? Number(input.rounds) : 10 });
      if (state.mode === 'challenge' && CATEGORIES.some((c) => !available.some((q) => q.category === c.id))) throw new QuizError('Faltan preguntas en alguna de las seis áreas.', 503);
      if (state.mode === 'practice') state.categories = CATEGORIES.filter((c) => available.some((q) => q.category === c.id && topics.includes(q.topic))).map((c) => c.id);
      const recentGames = await tx.quizGame.count({ where: { visitorId, createdAt: { gt: new Date(Date.now() - 3600_000) } } });
      if (recentGames >= 20) throw new QuizError('Ya has creado muchas partidas. Continúa una existente o espera un poco.', 429);
      if (state.mode === 'practice') await issueQuestion(tx, visitorId, state);
      const game = await tx.quizGame.create({ data: { visitorId, state: state as unknown as Prisma.InputJsonValue } });
      return publicGame(tx, game.id, state);
    }
    if (typeof input.gameId !== 'string' || input.gameId.length > 100) throw new QuizError('Falta la partida.');
    const game = await tx.quizGame.findFirst({ where: { id: input.gameId, visitorId } });
    if (!game) throw new QuizError('No se encuentra esta partida en este navegador.', 404);
    const state = game.state as unknown as GameState;
    if (state.mode === 'challenge' && state.players.length < 2) throw new QuizError('El modo juego requiere entre 2 y 6 jugadores. Empieza una nueva partida.', 409);
    if (state.version !== 2) throw new QuizError('Las reglas han cambiado. Empieza una nueva partida para jugar con la ruleta.', 409);
    const question = state.pending ? await tx.quizQuestion.findUnique({ where: { id: state.pending.questionId } }) : null;
    if (state.pending && question && !state.pending.answered && state.pending.deadline !== null && Date.now() >= state.pending.deadline) {
      settleAnswer(state, question.category as CategoryId, payload(question).correct, null, Date.now());
    }
    if (state.finished && !['state', 'end'].includes(String(input.action))) throw new QuizError('La partida ha terminado.', 409);
    if (input.action === 'end') {
      endGame(state);
    } else if (input.action === 'spin') {
      if (state.mode !== 'challenge' || state.pending) throw new QuizError('No puedes volver a tirar durante una pregunta.', 409);
      const eligible = eligibleCategories(state);
      if (!eligible.length) throw new QuizError('Ya has conseguido todas las insignias.', 409);
      state.activeCategory = eligible[randomInt(eligible.length)];
      state.players[state.turn].streak = 0;
    } else if (input.action === 'begin') {
      if (state.mode !== 'challenge' || !state.activeCategory) throw new QuizError('Tira de la ruleta antes de empezar.', 409);
      if (state.pending?.answered) throw new QuizError('Continúa desde el resultado de la pregunta.', 409);
      await issueQuestion(tx, visitorId, state);
    } else if (input.action === 'next') {
      if (input.nonce !== state.pending?.nonce) throw new QuizError('La partida ha cambiado. Recárgala para continuar.', 409);
      if (!advanceTurn(state)) throw new QuizError('Responde a la pregunta antes de continuar.', 409);
      if (state.mode === 'practice' || state.activeCategory) await issueQuestion(tx, visitorId, state);
    } else if (input.action === 'timer' || input.action === 'answer') {
      if (!state.pending || !question || input.nonce !== state.pending.nonce) throw new QuizError('Esta pregunta ya no está activa.', 409);
      if (!state.pending.answered) {
        if (input.action === 'timer') state.pending.deadline ??= Date.now() + TIMER_MS;
        else {
          const selected = input.selected;
          if (selected !== null && (typeof selected !== 'string' || !(OPTION_KEYS as readonly string[]).includes(selected) || !payload(question).options.some((o) => o.key === selected))) throw new QuizError('Selecciona una respuesta válida.');
          // null is only accepted after a server-verified deadline.
          if (selected === null) throw new QuizError('El tiempo aún no ha terminado.', 409);
          settleAnswer(state, question.category as CategoryId, payload(question).correct, selected as OptionKey, Date.now());
        }
      }
    } else if (input.action !== 'state') throw new QuizError('Acción no válida.');
    await tx.quizGame.update({ where: { id: game.id }, data: { state: state as unknown as Prisma.InputJsonValue } });
    return publicGame(tx, game.id, state, ['next', 'spin', 'begin', 'end'].includes(String(input.action)) ? undefined : question);
  }, { maxWait: 10_000, timeout: 20_000 });
}
