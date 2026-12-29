'use client';

import Link from 'next/link';
import { grupoDe } from '@/lib/grupos';
import type { Ponto } from '@/lib/tipos';
import { useGuia } from './guia/ContextoGuia';

export type Destaque = Pick<Ponto, 'id' | 'bairro' | 'nome' | 'categoria' | 'descricao'>;

export default function Destaques({ pontos, cidade }: { pontos: Destaque[]; cidade: string }) {
  const { selecionados } = useGuia();
  const visiveis = pontos.filter((p) => !selecionados.size || selecionados.has(grupoDe(p.categoria))).slice(0, 6);

  if (!visiveis.length) return <p className="aviso-filtro">Nenhum lugar nas categorias marcadas.</p>;
  return (
    <ol className="lista-destaques">
      {visiveis.map((p) => (
        <li key={p.id}>
          <Link className="cartao-destaque" href={`/${cidade}/${p.bairro}#${p.id}`}>
            <span className="cartao-categoria">{p.categoria}</span>
            <h3>{p.nome}</h3>
            <p>{p.descricao}</p>
          </Link>
        </li>
      ))}
    </ol>
  );
}
