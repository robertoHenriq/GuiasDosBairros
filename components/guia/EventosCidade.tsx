'use client';

import { useEffect, useState } from 'react';
import { distanciaEmKm, formatarDistancia } from '@/lib/distancia';
import { useGuia } from './ContextoGuia';
import ControleLocalizacao from './ControleLocalizacao';
import './guia.css';

export default function EventosCidade() {
  const { eventos, localizacao, marcadorSelecionado, selecionarMarcador, verNoMapa } = useGuia();
  const [proximosPrimeiro, setProximosPrimeiro] = useState(false);
  const ordenados = [...eventos].sort((a, b) => {
    if (proximosPrimeiro && localizacao) {
      const coordenadasA = a.lat != null && a.lon != null ? { lat: a.lat, lon: a.lon } : null;
      const coordenadasB = b.lat != null && b.lon != null ? { lat: b.lat, lon: b.lon } : null;
      const distanciaA = coordenadasA ? distanciaEmKm(localizacao, coordenadasA) : Number.POSITIVE_INFINITY;
      const distanciaB = coordenadasB ? distanciaEmKm(localizacao, coordenadasB) : Number.POSITIVE_INFINITY;
      if (distanciaA !== distanciaB) return distanciaA - distanciaB;
    }
    return a.inicio.localeCompare(b.inicio);
  });

  useEffect(() => {
    if (!marcadorSelecionado?.startsWith('evento-')) return;
    const card = document.getElementById(`cartao-${encodeURIComponent(marcadorSelecionado)}`);
    if (!card) return;
    const limites = card.getBoundingClientRect();
    if (limites.top < 0 || limites.bottom > window.innerHeight) {
      card.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    }
  }, [marcadorSelecionado, ordenados]);

  return (
    <>
      <div className="guia-controles controles-eventos">
        <label className="guia-ordem">Ordenar por
          <select value={proximosPrimeiro ? 'proximos' : 'data'}
            onChange={(evento) => setProximosPrimeiro(evento.target.value === 'proximos')}
            disabled={!localizacao} aria-label="Ordenar eventos">
            <option value="data">Data</option>
            <option value="proximos">Mais próximos de mim</option>
          </select>
        </label>
        <ControleLocalizacao />
      </div>
      {!eventos.length && (
        <div className="estado-vazio">
          <strong>Nada marcado por enquanto</strong>
          <p>Novos eventos entram aqui depois de aprovados.</p>
        </div>
      )}
      <div className="grade-listagem">
        {ordenados.map((evento) => {
          const coordenadas = evento.lat != null && evento.lon != null
            ? { lat: evento.lat, lon: evento.lon } : null;
          const mapId = `evento-${evento.id}`;
          const distancia = localizacao && coordenadas ? distanciaEmKm(localizacao, coordenadas) : null;
          return (
            <article id={`cartao-${encodeURIComponent(mapId)}`}
              className={`cartao-evento${marcadorSelecionado === mapId ? ' selecionado' : ''}`}
              key={evento.id} onMouseEnter={() => selecionarMarcador(mapId)}
              onFocusCapture={() => selecionarMarcador(mapId)}>
              <time dateTime={evento.inicio}>
                {new Date(evento.inicio).toLocaleDateString('pt-BR', {
                  day: '2-digit', month: 'short', timeZone: 'America/Fortaleza',
                })}
              </time>
              <div>
                {evento.oficial && <span className="selo oficial">✓ Oficial</span>}
                <span className="cartao-categoria">{evento.categoria}</span>
                <h2>{evento.nome}</h2>
                <p>{evento.descricao}</p>
                {evento.endereco && <address>{evento.endereco}</address>}
                {distancia !== null && <p className="empresa-distancia">{formatarDistancia(distancia)} de você</p>}
                <div className="empresa-acoes">
                  {coordenadas && <button type="button" className="acao principal" onClick={() => verNoMapa(mapId)}>
                    Ver no mapa
                  </button>}
                  {coordenadas && <a className="acao principal" target="_blank" rel="noopener noreferrer"
                    href={`https://www.google.com/maps/dir/?api=1&destination=${coordenadas.lat},${coordenadas.lon}`}>
                    Como chegar
                  </a>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
