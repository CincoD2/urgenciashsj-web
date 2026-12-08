import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { QUIZ_COOKIE, visitorIdentity } from '@/lib/salvany/server';
import type { GameState, QuestionPayload } from '@/lib/salvany/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex, nofollow' };
  const denied = () => new NextResponse(null, { status: 404, headers });
  try {
    const token = request.cookies.get(QUIZ_COOKIE)?.value;
    const gameId = request.nextUrl.searchParams.get('game');
    const { id } = await context.params;
    if (!token || !gameId || gameId.length > 100 || !/^[a-f0-9]{64}$/.test(id)) return denied();
    const game = await prisma.quizGame.findFirst({ where: { id: gameId, visitorId: visitorIdentity(token).id } });
    const state = game?.state as unknown as GameState | undefined;
    if (!state?.pending) return denied();
    const question = await prisma.quizQuestion.findUnique({ where: { id: state.pending.questionId } });
    const payload = question?.payload as unknown as QuestionPayload | undefined;
    if (!payload?.images.includes(id)) return denied();
    const image = await prisma.quizImage.findUnique({ where: { id } });
    if (!image) return denied();
    return new NextResponse(new Uint8Array(image.data), { headers: { ...headers, 'Content-Type': image.mime } });
  } catch { return new NextResponse(null, { status: 503, headers }); }
}
