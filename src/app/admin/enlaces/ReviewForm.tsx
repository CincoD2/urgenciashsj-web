'use client';

import { useActionState } from 'react';
import { SaveIcon } from '@/components/ActionIcons';
import { saveReview } from './actions';
import { statusLabels, statuses, type ReviewStatus } from './types';

export default function ReviewForm({ incidentKey, status, note }: { incidentKey: string; status: ReviewStatus; note: string }) {
  const [state, action, pending] = useActionState(saveReview, { message: '', ok: false });
  const buttonClass = 'inline-flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3d7684] disabled:cursor-not-allowed disabled:opacity-60';

  return <form action={action} className="flex min-w-64 flex-col gap-3">
    <input type="hidden" name="key" value={incidentKey} />
    <div role="group" aria-label="Estado de revisión" className="flex flex-wrap gap-2">
      {statuses.map(value => <button
        key={value}
        type="submit"
        name="intent"
        value={value}
        aria-pressed={status === value}
        disabled={pending}
        className={`${buttonClass} ${status === value
          ? 'border-[#1f4c57] bg-[#e7f0f2] text-[#1f4c57] hover:bg-[#dfe9eb]'
          : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#1f4c57]/40 hover:bg-[#f6f9fa]'}`}
      >{value === 'ignored' ? 'Ignorar' : statusLabels[value]}</button>)}
    </div>
    <textarea aria-label="Nota de revisión" name="note" defaultValue={note} maxLength={1000} placeholder="Nota opcional" rows={2} className="rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-700 focus:border-[#3d7684] focus:outline-none focus:ring-2 focus:ring-[#3d7684]/20" />
    <button type="submit" name="intent" value="note" disabled={pending} className={`${buttonClass} self-start border-[#c9dadd] bg-[#e7f0f2] text-[#1f4c57] hover:border-[#1f4c57]/40 hover:bg-[#f6f9fa]`}><SaveIcon /><span>{pending ? 'Guardando…' : 'Guardar nota'}</span></button>
    <p role="status" className={state.message ? `rounded-md border px-3 py-2 text-sm ${state.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-rose-200 bg-rose-50 text-rose-700'}` : ''}>{state.message}</p>
  </form>;
}
