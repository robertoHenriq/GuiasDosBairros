'use client';

import { useMemo, type CSSProperties } from 'react';
import { configurarZona } from '@/lib/zonesConfig';
import { distanciaEmKm, formatarDistancia } from '@/lib/distancia';
import type { NormalizedCompany } from '@/lib/tipos';
import FotoEmpresa from './FotoEmpresa';
import { IconeInstagram, IconeRota, IconeSite } from './Icones';
import { useGuia } from './ContextoGuia';

export default function CartaoEmpresa({ empresa: e, bairroNome }: {
  empresa: NormalizedCompany; bairroNome: string;
}) {
  const maps = `https://www.google.com/maps/search/?api=1&query=${e.lat},${e.lon}`;
  const externo = { target: '_blank', rel: 'noopener noreferrer' };
  const { localizacao, marcadorSelecionado, selecionarMarcador, verNoMapa } = useGuia();
  const mapId = `empresa-${e.id}`;
  const selecionado = marcadorSelecionado === mapId;
  const zona = e.zona ? configurarZona(e.zona) : null;
  const distancia = localizacao ? distanciaEmKm(localizacao, e) : null;
  const funcionamento = useMemo(() => {
    if (!e.horario) return null;
    if (/24\s*h(?:oras?)?|24\/7/i.test(e.horario)) return 'Aberto';
    const faixa = e.horario.trim().match(/^(\d{1,2}):(\d{2})\s*(?:às|[-–])\s*(\d{1,2}):(\d{2})$/i);
    if (!faixa) return null;
    const [, horaAbre, minutoAbre, horaFecha, minutoFecha] = faixa;
    const agora = new Date();
    const atual = agora.getHours() * 60 + agora.getMinutes();
    const abre = Number(horaAbre) * 60 + Number(minutoAbre);
    const fecha = Number(horaFecha) * 60 + Number(minutoFecha);
    const aberto = fecha > abre ? atual >= abre && atual < fecha : atual >= abre || atual < fecha;
    return aberto ? 'Aberto agora' : 'Fechado agora';
  }, [e.horario]);

  return (
    <li id={`cartao-${encodeURIComponent(mapId)}`}
      className={`cartao-empresa${e.isFeatured ? ' destaque' : ''}${selecionado ? ' selecionado' : ''}`}
      onMouseEnter={() => selecionarMarcador(mapId)}
      onFocusCapture={() => selecionarMarcador(mapId)}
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
        {funcionamento && <span className={`empresa-status ${funcionamento === 'Aberto' || funcionamento === 'Aberto agora' ? 'aberto' : 'fechado'}`}>
          {funcionamento}
        </span>}
        {distancia !== null && <p className="empresa-distancia">{formatarDistancia(distancia)} de você</p>}
        {e.telefone && <p><a href={`tel:${e.telefone.replace(/[^\d+]/g, '')}`}>{e.telefone}</a></p>}

        <span className="empresa-bairro">{bairroNome}</span>

        <div className="empresa-acoes">
          <button type="button" className="acao principal" onClick={() => verNoMapa(mapId)}>Ver no mapa</button>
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
