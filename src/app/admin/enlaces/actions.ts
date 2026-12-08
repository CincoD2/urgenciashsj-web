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
  const intent = String(form.get('intent') ?? '');
  const status = intent as ReviewStatus;
  const note = String(form.get('note') ?? '').trim();
  if (!/^[a-f0-9]{32}$/.test(key) || (intent !== 'note' && !statuses.includes(status)) || note.length > 1000) {
    return { ok: false, message: 'Datos de revisión no válidos.' };
  }
  try {
    if (intent === 'note') {
      // A note must not change the status or the time of the last status review.
      await prisma.linkReview.upsert({
        where: { key },
        create: { key, status: 'pending', note, reviewedBy: session.user.id },
        update: { note },
      });
    } else {
      const data = { status, note, reviewedAt: new Date(), reviewedBy: session.user.id };
      await prisma.linkReview.upsert({ where: { key }, create: { key, ...data }, update: data });
    }
    revalidatePath('/admin/enlaces');
    return { ok: true, message: intent === 'note' ? 'Nota guardada.' : 'Revisión guardada.' };
  } catch {
    return { ok: false, message: 'No se pudo guardar la revisión. Inténtalo de nuevo.' };
  }
}
