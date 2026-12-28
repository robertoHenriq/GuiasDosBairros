'use client';

import Link from 'next/link';
import { useState } from 'react';
import { normalizar } from '@/lib/texto';
import type { ItemBusca } from '@/lib/tipos';

export default function Busca({ itens }: { itens: ItemBusca[] }) {
  const [busca, setBusca] = useState('');
  const palavras = normalizar(busca).split(/\s+/).filter(Boolean);
  const achados = palavras.length
    ? itens.filter((i) => palavras.every((p) => i.texto.includes(p)))
        // quem contém a frase inteira vem primeiro
        .sort((a, b) => Number(b.texto.includes(palavras.join(' '))) - Number(a.texto.includes(palavras.join(' '))))
        .slice(0, 8)
    : [];

  return (
    <div className="busca" role="search">
      <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && setBusca('')}
        placeholder="Buscar bairro, lugar ou palavra (ex.: pôr do sol)" aria-label="Buscar no guia" />
      {palavras.length > 0 && (
        <ul>
          {achados.map((i) => (
            <li key={i.href}>
              <Link href={i.href} onClick={() => setBusca('')}>
                <strong>{i.titulo}</strong> <small>{i.detalhe}</small>
              </Link>
            </li>
          ))}
          {!achados.length && <li className="vazio">Nada encontrado</li>}
        </ul>
      )}
    </div>
  );
}
