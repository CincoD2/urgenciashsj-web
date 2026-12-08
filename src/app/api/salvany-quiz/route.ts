import { NextRequest, NextResponse } from 'next/server';
import { catalog, cookieOptions, limitRequest, play, QUIZ_COOKIE, QuizError, visitorIdentity } from '@/lib/salvany/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' };

function failure(error: unknown) {
  if (error instanceof QuizError) return NextResponse.json({ error: error.message }, { status: error.status, headers });
  console.error('Salvany Quiz: request failed', error instanceof Error ? error.message : 'unknown error');
  return NextResponse.json({ error: 'No se ha podido conectar con Salvany Quiz. Inténtalo de nuevo en unos instantes.' }, { status: 503, headers });
}

export async function GET(request: NextRequest) {
  try { await limitRequest(request, false); return NextResponse.json(await catalog(), { headers }); }
  catch (error) { return failure(error); }
}

export async function POST(request: NextRequest) {
  try {
    const origin = request.headers.get('origin');
    if (origin && new URL(origin).host !== request.headers.get('host')) throw new QuizError('Origen no permitido.', 403);
    if (request.headers.get('sec-fetch-site') === 'cross-site') throw new QuizError('Origen no permitido.', 403);
    if (!request.headers.get('content-type')?.includes('application/json')) throw new QuizError('Formato no permitido.', 415);
    const raw = await request.text();
    if (raw.length > 12_000) throw new QuizError('Petición demasiado grande.', 413);
    let input: Record<string, unknown>;
    try { input = JSON.parse(raw); } catch { throw new QuizError('Petición no válida.'); }
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new QuizError('Petición no válida.');
    await limitRequest(request, ['create', 'next', 'begin'].includes(String(input.action)));
    const visitor = visitorIdentity(request.cookies.get(QUIZ_COOKIE)?.value);
    const game = await play(visitor.id, input);
    const response = NextResponse.json(game, { headers });
    response.cookies.set(QUIZ_COOKIE, visitor.token, cookieOptions);
    return response;
  } catch (error) { return failure(error); }
}
