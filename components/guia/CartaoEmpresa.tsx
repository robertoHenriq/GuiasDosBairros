'use client';

import { useMemo, type CSSProperties } from 'react';
import { miniMapa } from '@/lib/mini-mapa';
import { configurarZona } from '@/lib/zonesConfig';
import type { NormalizedCompany, GeometriaArea } from '@/lib/tipos';
import FotoEmpresa from './FotoEmpresa';
import { IconeInstagram, IconeRota, IconeSite } from './Icones';
import MiniMapaBairro from './MiniMapaBairro';

export default function CartaoEmpresa({ empresa: e, area, bairroNome }: {
  empresa: NormalizedCompany; area?: GeometriaArea; bairroNome: string;
}) {
  const maps = `https://www.google.com/maps/search/?api=1&query=${e.lat},${e.lon}`;
  const externo = { target: '_blank', rel: 'noopener noreferrer' };
  // conteúdo do Google não pode aparecer sobre um desenho de mapa que não seja dele
  const mapa = useMemo(() => area && e.fonte !== 'google' ? miniMapa(area, e.lon, e.lat) : undefined, [area, e]);
  const zona = e.zona ? configurarZona(e.zona) : null;

  return (
    <li className={e.isFeatured ? 'cartao-empresa destaque' : 'cartao-empresa'}
      style={zona ? { '--zona-cor': zona.cor, '--zona-texto': zona.corTexto } as CSSProperties : undefined}>
      <div className="empresa-foto">
        <FotoEmpresa empresa={e} />
        {e.isFeatured && <span className="empresa-selo">
          ★ {e.featuredLabel || 'Destaque'}{e.featuredRank ? ` #${e.featuredRank}` : ''}
        </span>}
      </div>

      <div className="empresa-corpo">
        <div className="empresa-etiquetas">
          <span className="cartao-categoria">{e.categoria}</span>
          {zona && <span className="badge-zona"
            style={{ '--zona-cor': zona.cor, '--zona-texto': zona.corTexto } as CSSProperties}>
            {zona.nome}
          </span>}
          {e.nota !== undefined && <span className="empresa-nota">★ {e.nota.toFixed(1)}{e.avaliacoes ? ` (${e.avaliacoes})` : ''}</span>}
        </div>
        <h3>{e.nome}</h3>
        <p>{e.endereco}</p>
        {e.horario && <p className="empresa-horario">{e.horario}</p>}
        {e.telefone && <p><a href={`tel:${e.telefone.replace(/[^\d+]/g, '')}`}>{e.telefone}</a></p>}

        <a className="empresa-mapa acao" href={maps} {...externo} aria-label={`Ver ${e.nome} no Google Maps`}>
          {mapa && <MiniMapaBairro mapa={mapa} />}
          <span>{bairroNome}</span>
        </a>

        <div className="empresa-acoes">
          <a className="acao principal" href={maps} {...externo}><IconeRota /> Como chegar</a>
          {e.site && <a className="acao" href={e.site} {...externo} aria-label={`Site de ${e.nome}`}><IconeSite /> Site</a>}
          {e.facebook && <a className="acao" href={e.facebook} {...externo} aria-label={`Facebook de ${e.nome}`}><IconeSite /> Facebook</a>}
          {e.instagram && <a className="acao" href={e.instagram} {...externo} aria-label={`Instagram de ${e.nome}`}><IconeInstagram /> Instagram</a>}
        </div>
        {e.fonte === 'google' && <small className="empresa-fonte">Google Maps</small>}
      </div>
    </li>
  );
}
