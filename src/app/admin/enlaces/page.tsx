import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import AdminNav from '../AdminNav';
import { getIncidents } from './data';
import { statuses, statusLabels } from './types';
import ReviewForm from './ReviewForm';
import CopyLink from './CopyLink';

export const dynamic = 'force-dynamic';

function safeHref(value: string) {
  // Recorded URLs and referrers are untrusted input.
  if (/[\u0000-\u0020\u007f]/.test(value)) return null;
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return value;
  try {
    const url = new URL(value);
    if (['http:', 'https:'].includes(url.protocol)) return url.href;
  } catch { /* Display malformed values as text. */ }
  return null;
}

function RecordedLink({ value }: { value: string }) {
  const href = safeHref(value);
  return href ? <a href={href} target="_blank" rel="noopener noreferrer" className="break-all text-[#1f4c57] underline">{value}</a>
    : <span className="break-all">{value || 'Origen no registrado'}</span>;
}

export default async function AdminLinksPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== 'ADMIN') redirect('/');
  const params = await searchParams;
  const kind = params.type === 'external' ? 'external' : 'internal';
  const status = typeof params.status === 'string' && [...statuses, 'all'].includes(params.status) ? params.status : 'pending';
  const days = ['7', '30', '90'].includes(String(params.days)) ? Number(params.days) : 0;
  const query = typeof params.q === 'string' ? params.q.trim().slice(0, 200) : '';
  const requestedPage = Number(params.page);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, 100000) : 1;
  const { rows, total } = await getIncidents(kind, status, days, query, page);
  const pages = Math.max(1, Math.ceil(total / 25));
  function url(changes: Record<string, string>) {
    return `/admin/enlaces?${new URLSearchParams({ type: kind, status, days: String(days), q: query, page: String(page), ...changes })}`;
  }
  return <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-12">
    <header>
      <h1 className="text-3xl font-semibold">Enlaces con errores</h1>
      <p className="mt-2 text-sm text-neutral-600">Localiza incidencias y lleva el seguimiento de sus correcciones.</p>
      <div className="mt-4"><AdminNav current="enlaces" /></div>
    </header>
    <div className="rounded-2xl border border-neutral-200 bg-[#f6f9fa] p-6 text-sm leading-relaxed text-neutral-600 shadow-sm">
      Se muestran errores registrados durante la navegación, no un rastreo completo de la web.
      Los errores externos 403, 405 o de conexión pueden ser temporales o deberse a bloqueos de comprobaciones automáticas.
      Abre el origen para localizar el enlace y corregirlo en su contenido. Si un enlace resuelto vuelve a fallar, se mostrará como pendiente.
    </div>
    <nav aria-label="Tipo de enlace" className="flex flex-wrap gap-2">
      {([['internal', 'Páginas internas (404)'], ['external', 'Enlaces externos']] as const).map(([value, label]) =>
        <Link key={value} href={url({ type: value, page: '1' })} aria-current={kind === value ? 'page' : undefined}
          className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${kind === value ? 'border-[#1f4c57] bg-[#e7f0f2] text-[#1f4c57]' : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#1f4c57]/40'}`}>{label}</Link>)}
    </nav>
    <form className="flex flex-wrap items-end gap-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
      <input type="hidden" name="type" value={kind} />
      <label className="flex flex-col gap-2 text-sm font-medium text-neutral-700">Estado
        <select name="status" defaultValue={status} className="rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-700 focus:border-[#3d7684] focus:outline-none focus:ring-2 focus:ring-[#3d7684]/20">
          {statuses.map(value => <option key={value} value={value}>{statusLabels[value]}</option>)}
          <option value="all">Todos</option>
        </select>
      </label>
      <label className="flex flex-col gap-2 text-sm font-medium text-neutral-700">Última detección
        <select name="days" defaultValue={days} className="rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-700 focus:border-[#3d7684] focus:outline-none focus:ring-2 focus:ring-[#3d7684]/20">
          <option value="0">Todo el historial</option><option value="7">Últimos 7 días</option><option value="30">Últimos 30 días</option><option value="90">Últimos 90 días</option>
        </select>
      </label>
      <label className="flex flex-1 flex-col gap-2 text-sm font-medium text-neutral-700">Buscar enlace u origen
        <input name="q" defaultValue={query} maxLength={200} className="min-w-48 rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-700 focus:border-[#3d7684] focus:outline-none focus:ring-2 focus:ring-[#3d7684]/20" />
      </label>
      <button className="inline-flex items-center justify-center gap-2 rounded-md border border-[#c9dadd] bg-[#e7f0f2] px-3 py-2 text-sm font-semibold text-[#1f4c57] shadow-sm transition hover:border-[#1f4c57]/40 hover:bg-[#f6f9fa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3d7684] disabled:cursor-not-allowed disabled:opacity-60">Filtrar</button>
    </form>
    <section className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
      <p className="mb-4 text-sm text-neutral-600">{total} incidencias agrupadas por enlace y origen · Ordenadas por última detección</p>
      {rows.length === 0 ? <p className="py-8 text-center text-neutral-600">No hay incidencias con estos filtros.</p> :
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500"><tr className="border-b border-neutral-100">{['Enlace y origen', 'Error', 'Detecciones', 'Revisión'].map(label => <th key={label} scope="col" className="p-3">{label}</th>)}</tr></thead>
          <tbody>{rows.map(row => <tr key={row.key} className="border-b border-neutral-100 align-top last:border-0">
            <td className="max-w-md p-3"><RecordedLink value={row.target} /><CopyLink value={row.target} /><p className="mt-3 text-xs text-neutral-500">Origen</p><RecordedLink value={row.source} /></td>
            <td className="max-w-48 break-words p-3">{row.error}<p className="mt-2"><span className="inline-flex rounded-full border border-[#c9dadd] bg-[#e7f0f2] px-2 py-1 text-xs font-semibold text-[#1f4c57]">{statusLabels[row.status]}</span></p></td>
            <td className="p-3">{row.hits} veces<p className="mt-2 text-xs text-neutral-500">Última: {row.latest.toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })}</p></td>
            <td className="p-3"><ReviewForm key={`${row.key}-${row.status}-${row.note}`} incidentKey={row.key} status={row.status} note={row.note} /></td>
          </tr>)}</tbody>
        </table>}
    </section>
    <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-600 shadow-sm">
      {page > 1 ? <Link href={url({ page: String(page - 1) })} className="rounded-md bg-[#1f4c57] px-3 py-1 font-semibold !text-white no-underline hover:!text-white">Anterior</Link> : <span />}
      <span>Página {page} de {pages}</span>
      {page < pages ? <Link href={url({ page: String(page + 1) })} className="rounded-md bg-[#1f4c57] px-3 py-1 font-semibold !text-white no-underline hover:!text-white">Siguiente</Link> : <span />}
    </nav>
  </main>;
}
