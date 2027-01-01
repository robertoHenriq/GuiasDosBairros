'use client';

import type { CSSProperties } from 'react';
import { ZONES_CONFIG, type ZoneId } from '@/lib/zonesConfig';
import { useGuia } from './ContextoGuia';

export default function BotoesZona({ contagem, totalGeral }: {
  contagem?: ReadonlyMap<ZoneId, number>;
  totalGeral?: number;
}) {
  const { zonaSelecionada, selecionarZona } = useGuia();
  const total = totalGeral ?? (contagem
    ? [...contagem.values()].reduce((soma, quantidade) => soma + quantidade, 0) : undefined);

  return (
    <div className="chips chips-zonas" role="group" aria-label="Filtrar por zona geográfica">
      <button type="button" aria-pressed={!zonaSelecionada} onClick={() => selecionarZona(null)}>
        Todas as Zonas{total !== undefined && <small>{total}</small>}
      </button>
      {ZONES_CONFIG.map((zona) => (
        <button key={zona.id} type="button" aria-pressed={zonaSelecionada === zona.id}
          onClick={() => selecionarZona(zona.id)}
          style={{ '--zona-cor': zona.cor, '--zona-texto': zona.corTexto } as CSSProperties}>
          {zona.nome}{contagem?.has(zona.id) && <small>{contagem.get(zona.id)}</small>}
        </button>
      ))}
    </div>
  );
}
