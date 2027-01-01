'use client';

import Link from 'next/link';
import type { CSSProperties } from 'react';
import { grupoDe } from '@/lib/grupos';
import { ordenarDestaques } from '@/lib/destaques';
import type { Ponto } from '@/lib/tipos';
import { configurarZona, zonaDoBairro } from '@/lib/zonesConfig';
import { useGuia } from './guia/ContextoGuia';

export type Destaque = Pick<Ponto,
  'id' | 'bairro' | 'nome' | 'categoria' | 'descricao' | 'isFeatured' | 'featuredRank' | 'featuredLabel'>;

export default function Destaques({ pontos, cidade }: { pontos: Destaque[]; cidade: string }) {
  const { selecionados, zonaSelecionada } = useGuia();
  const visiveis = ordenarDestaques(pontos.filter((p) =>
    (!selecionados.size || selecionados.has(grupoDe(p.categoria)))
      && (!zonaSelecionada || zonaDoBairro(p.bairro) === zonaSelecionada))).slice(0, 3);

  if (!visiveis.length) return <p className="aviso-filtro">Nenhum lugar nas categorias marcadas.</p>;
  return (
    <ol className="lista-destaques">
      {visiveis.map((p) => (
        <li key={p.id}>
          <Link className="cartao-destaque" href={`/${cidade}/${p.bairro}#${p.id}`}>
            <span className="cartao-categoria">{p.categoria}</span>
            {zonaDoBairro(p.bairro) && (() => {
              const zona = configurarZona(zonaDoBairro(p.bairro)!);
              return <span className="badge-zona"
                style={{ '--zona-cor': zona.cor, '--zona-texto': zona.corTexto } as CSSProperties}>
                {zona.nome}
              </span>;
            })()}
            {p.isFeatured && <span className="selo-destaque">
              ★ {p.featuredLabel || 'Destaque'}{p.featuredRank ? ` #${p.featuredRank}` : ''}
            </span>}
            <h3>{p.nome}</h3>
            <p>{p.descricao}</p>
          </Link>
        </li>
      ))}
    </ol>
  );
}
