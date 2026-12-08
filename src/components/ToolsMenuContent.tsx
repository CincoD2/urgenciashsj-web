'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import { createResourceSearch } from '@/lib/resourceSearch';
import { TOOL_CATEGORIES, TOOLS_MENU, toolBelongsToCategory } from '@/lib/toolsCatalog';

const QUICK_LINKS = ['/escalas/OrionSF', '/escalas/triaje-manchester', '/inhaladores', '/escalas/standycalc'];
const MENU_CATEGORIES = [...TOOL_CATEGORIES].sort((a, b) =>
  a.label.localeCompare(b.label, 'es', { sensitivity: 'base' }),
);

export default function ToolsMenuContent({ onNavigate }: { onNavigate: () => void }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const id = useId();
  const matches = createResourceSearch(query);
  const groups = MENU_CATEGORIES.filter(group => category === 'all' || group.id === category).map(group => ({
    ...group,
    tools: TOOLS_MENU.filter(tool => toolBelongsToCategory(tool, group.id)
      && matches([tool.searchText, group.label])),
  })).filter(group => group.tools.length > 0);
  const total = new Set(groups.flatMap(group => group.tools.map(tool => tool.id))).size;

  return <div className="flex min-h-0 flex-col text-[#2b5d68]">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dfe9eb] pb-3">
      <span className="text-sm font-semibold">Encuentra una herramienta</span>
      <Link href="/escalas" onClick={onNavigate} className="text-xs font-semibold underline underline-offset-4">Ver todas las herramientas →</Link>
    </div>
    <div className="grid gap-2 py-3 sm:grid-cols-[1fr_auto]">
      <label className="sr-only" htmlFor={`${id}-search`}>Buscar herramienta</label>
      <input id={`${id}-search`} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar: triaje, sepsis, sodio…" className="min-w-0 w-full rounded-md border border-[#c9dadd] bg-white px-3 py-2 text-sm text-neutral-800 outline-none focus:border-[#3d7684] focus:ring-2 focus:ring-[#3d7684]/20" />
      <label className="sr-only" htmlFor={`${id}-category`}>Filtrar por categoría</label>
      <select id={`${id}-category`} value={category} onChange={event => setCategory(event.target.value)} className="min-w-0 rounded-md border border-[#c9dadd] bg-white px-3 py-2 text-sm text-[#2b5d68] focus:outline-[#3d7684]">
        <option value="all">Todas las categorías</option>
        {MENU_CATEGORIES.map(group => <option key={group.id} value={group.id}>{group.label}</option>)}
      </select>
    </div>
    {!query && category === 'all' && <div className="mb-3 flex flex-wrap gap-2" aria-label="Accesos rápidos">
      {QUICK_LINKS.map(href => TOOLS_MENU.find(tool => tool.href === href)).filter(tool => tool !== undefined).map(tool =>
        <Link key={tool.href} href={tool.href} onClick={onNavigate} className="rounded-full border border-[#c9dadd] bg-[#e7f0f2] px-3 py-1.5 text-xs font-semibold !text-[#1f4c57] transition hover:bg-[#dfe9eb]">{tool.title}</Link>)}
    </div>}
    <p role="status" className="mb-2 text-xs text-neutral-500">{total} herramientas{query || category !== 'all' ? ' encontradas' : ' por categoría'}</p>
    <div className="max-h-[45dvh] overflow-y-auto overscroll-contain pr-2 [scrollbar-color:#3d7684_#e7f0f2] lg:max-h-[min(50dvh,28rem)]">
      {total === 0 ? <p className="py-6 text-center text-sm text-neutral-600">No hay resultados. Prueba otro término o categoría.</p> :
        <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map(group => <section key={group.id} aria-labelledby={`${id}-${group.id}`}>
            <h3 id={`${id}-${group.id}`} className="mb-1 border-b border-[#dfe9eb] pb-1 text-xs font-semibold uppercase tracking-wide text-[#2b5d68]">{group.label}</h3>
            <ul className="space-y-0.5">
              {group.tools.map(tool => <li key={tool.href}><Link href={tool.href} onClick={onNavigate} className="block rounded-md px-2 py-2 text-sm leading-snug !text-[#2b5d68] transition hover:bg-[#e7f0f2] focus-visible:bg-[#e7f0f2] focus-visible:outline-[#3d7684]">{tool.title}</Link></li>)}
            </ul>
          </section>)}
        </div>}
    </div>
  </div>;
}
