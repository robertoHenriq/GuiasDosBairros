'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { PropsBairro } from '@/lib/tipos';

const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

interface Props { bairros: PropsBairro[]; cidade: string; atual?: string; }

export default function ListaBairros({ bairros, cidade, atual }: Props) {
  const [busca, setBusca] = useState('');
  const q = normalizar(busca.trim());

  return (
    <nav aria-label="Bairros">
      <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)}
        placeholder="Buscar bairro…" aria-label="Buscar bairro" />
      <ul className="lista">
        {bairros.map((b) => (
          // todos os links ficam no HTML (bom para o Google); a busca só esconde
          <li key={b.slug} hidden={!normalizar(b.nome).includes(q)}>
            <Link href={`/${cidade}/${b.slug}`} aria-current={b.slug === atual ? 'page' : undefined}>
              {b.nome}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
