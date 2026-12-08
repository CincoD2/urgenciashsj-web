'use server';

import { getServerSession } from 'next-auth';
import { revalidatePath } from 'next/cache';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { statuses, type ReviewStatus } from './types';

export async function saveReview(_previous: { message: string; ok: boolean }, form: FormData) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== 'ADMIN') {
    return { ok: false, message: 'No autorizado.' };
  }
  const key = String(form.get('key') ?? '');
  const status = String(form.get('status') ?? '') as ReviewStatus;
  const note = String(form.get('note') ?? '').trim();
  if (!/^[a-f0-9]{32}$/.test(key) || !statuses.includes(status) || note.length > 1000) {
    return { ok: false, message: 'Datos de revisión no válidos.' };
  }
  try {
    const data = { status, note, reviewedAt: new Date(), reviewedBy: session.user.id };
    await prisma.linkReview.upsert({ where: { key }, create: { key, ...data }, update: data });
    revalidatePath('/admin/enlaces');
    return { ok: true, message: 'Revisión guardada.' };
  } catch {
    return { ok: false, message: 'No se pudo guardar la revisión. Inténtalo de nuevo.' };
  }
}
