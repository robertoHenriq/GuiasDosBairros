'use client';

import Link from 'next/link';
import type { CSSProperties } from 'react';
import { configurarZona, zonaDoBairro, type ZoneId } from '@/lib/zonesConfig';
import BotoesZona from './guia/BotoesZona';
import { useGuia } from './guia/ContextoGuia';

interface Props { bairros: { nome: string; slug: string; zona?: string }[]; cidade: string; }

export default function ListaBairros({ bairros, cidade }: Props) {
  const { zonaSelecionada } = useGuia();
  const bairrosComZona = bairros.map((bairro) => ({
    ...bairro,
    zonaGeografica: zonaDoBairro(bairro.slug, bairro.nome),
  }));
  const contagem = new Map<ZoneId, number>();
  for (const bairro of bairrosComZona) {
    const zona = bairro.zonaGeografica;
    if (zona) contagem.set(zona, (contagem.get(zona) ?? 0) + 1);
  }
  const semZona = bairrosComZona.filter((bairro) => !bairro.zonaGeografica).length;

  return (
    <nav aria-label="Bairros">
      <BotoesZona contagem={contagem} totalGeral={bairros.length} />
      {semZona > 0 && <p className="aviso-zona">{semZona} bairros sem zona definida continuam em “Todas as Zonas”.</p>}
      <ul className="lista">
        {bairrosComZona.map((b) => (
          <li key={b.slug} hidden={zonaSelecionada !== null && b.zonaGeografica !== zonaSelecionada}>
            <Link href={`/${cidade}/${b.slug}`}>
              {b.nome}
              {b.zonaGeografica && (() => {
                const zona = configurarZona(b.zonaGeografica);
                return <span className="badge-zona"
                  style={{ '--zona-cor': zona.cor, '--zona-texto': zona.corTexto } as CSSProperties}>
                  {zona.nome}
                </span>;
              })()}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
