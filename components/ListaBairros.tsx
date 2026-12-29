'use client';

import Link from 'next/link';
import { useState } from 'react';

interface Props { bairros: { nome: string; slug: string; zona?: string }[]; cidade: string; }

export default function ListaBairros({ bairros, cidade }: Props) {
  const [zona, setZona] = useState('');
  const zonas = [...new Set(bairros.flatMap((b) => b.zona ? [b.zona] : []))].sort();

  return (
    <nav aria-label="Bairros">
      {zonas.length > 0 && (
        <div className="filtros">
          {['', ...zonas].map((z) => (
            <button key={z} aria-pressed={z === zona} onClick={() => setZona(z)}>{z || 'Todos'}</button>
          ))}
        </div>
      )}
      <ul className="lista">
        {bairros.map((b) => (
          // todos os links ficam no HTML (bom para o Google); o filtro só esconde
          <li key={b.slug} hidden={zona !== '' && b.zona !== zona}>
            <Link href={`/${cidade}/${b.slug}`}>{b.nome}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
