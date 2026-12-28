'use client';

import { LngLatBounds, Map as MapaGL, Marker, NavigationControl, Popup, type MapGeoJSONFeature } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useRouter, useSelectedLayoutSegment } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { ColecaoBairros, Ponto } from '@/lib/tipos';

interface Props { geo: ColecaoBairros; cidade: string; pontos: Ponto[]; }

function limites(features: ColecaoBairros['features']) {
  const b = new LngLatBounds();
  for (const { geometry: g } of features) {
    const poligonos = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    poligonos.forEach((p) => p[0].forEach((c) => b.extend(c)));
  }
  return b;
}

/** Fica no layout da cidade: não é recriado ao trocar de bairro, só desliza até ele. */
export default function MapaBairros({ geo, cidade, pontos }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const [mapa, setMapa] = useState<MapaGL | null>(null);
  const router = useRouter();
  const selecionado = useSelectedLayoutSegment() ?? '';

  useEffect(() => {
    const css = getComputedStyle(document.documentElement);
    const cor = (nome: string) => css.getPropertyValue(nome).trim();
    const m = new MapaGL({
      container: caixa.current!,
      style: {
        version: 8,
        sources: { bairros: { type: 'geojson', data: geo, promoteId: 'slug' } },
        layers: [
          { id: 'mar', type: 'background', paint: { 'background-color': cor('--mar') } },
          { id: 'areas', type: 'fill', source: 'bairros', paint: { 'fill-color': cor('--terra') } },
          { id: 'bordas', type: 'line', source: 'bairros', paint: { 'line-color': cor('--cartao'), 'line-width': 1.2 } },
        ],
      },
      bounds: limites(geo.features),
      fitBoundsOptions: { padding: 20 },
      dragRotate: false,
    });
    m.addControl(new NavigationControl({ showCompass: false }));

    const dica = new Popup({ closeButton: false, closeOnClick: false });
    let sobre: string | undefined;
    const limpar = () => {
      if (sobre) m.setFeatureState({ source: 'bairros', id: sobre }, { sobre: false });
      sobre = undefined;
      dica.remove();
      m.getCanvas().style.cursor = '';
    };
    const propriedades = (f: MapGeoJSONFeature) => f.properties as { slug: string; nome: string };

    m.on('mousemove', 'areas', (e) => {
      const { slug, nome } = propriedades(e.features![0]);
      if (slug !== sobre) limpar();
      sobre = slug;
      m.setFeatureState({ source: 'bairros', id: slug }, { sobre: true });
      m.getCanvas().style.cursor = 'pointer';
      dica.setLngLat(e.lngLat).setText(nome).addTo(m);
    });
    m.on('mouseleave', 'areas', limpar);
    m.on('click', 'areas', (e) => router.push(`/${cidade}/${propriedades(e.features![0]).slug}`));
    m.once('load', () => setMapa(m));

    return () => { setMapa(null); m.remove(); };
  }, [geo, cidade, router]);

  useEffect(() => {
    if (!mapa) return;
    const css = getComputedStyle(document.documentElement);
    const cor = (nome: string) => css.getPropertyValue(nome).trim();
    mapa.setPaintProperty('areas', 'fill-color', ['case',
      ['==', ['get', 'slug'], selecionado], cor('--destaque'),
      ['boolean', ['feature-state', 'sobre'], false], cor('--terra-sobre'),
      cor('--terra')]);

    const alvo = geo.features.filter((f) => f.properties.slug === selecionado);
    const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
    mapa.fitBounds(limites(alvo.length ? alvo : geo.features),
      { padding: alvo.length ? 60 : 20, duration: semMovimento ? 0 : 600 });

    const marcadores = pontos.filter((p) => p.bairro === selecionado).map((p) =>
      new Marker({ color: cor('--principal') || '#146c48' })
        .setLngLat([p.lon, p.lat])
        .setPopup(new Popup().setText(p.nome))
        .addTo(mapa));
    return () => marcadores.forEach((x) => x.remove());
  }, [mapa, selecionado, geo, pontos]);

  return (
    <div className="mapa-caixa">
      <div ref={caixa} className="mapa" role="region" aria-label="Mapa dos bairros" />
      {!mapa && <div className="esqueleto sobre-mapa" aria-hidden="true" />}
    </div>
  );
}
