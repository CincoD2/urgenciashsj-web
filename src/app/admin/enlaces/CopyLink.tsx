'use client';

import { useState } from 'react';

export default function CopyLink({ value }: { value: string }) {
  const [message, setMessage] = useState('');
  return <div className="mt-2">
    <button type="button" className="text-xs text-[#1f4c57] underline" onClick={async () => {
      try {
        await navigator.clipboard.writeText(value);
        setMessage('Enlace copiado');
      } catch {
        setMessage('No se pudo copiar. Selecciona la URL para copiarla.');
      }
    }}>Copiar enlace</button>
    <span role="status" className="ml-2 text-xs text-neutral-500">{message}</span>
  </div>;
}
