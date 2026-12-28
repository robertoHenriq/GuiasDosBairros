'use client';

import { LngLatBounds, Map as MapaGL, NavigationControl, Popup, type MapGeoJSONFeature } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import type { ColecaoBairros } from '@/lib/tipos';

interface Props { geo: ColecaoBairros; cidade: string; selecionado?: string; }

function limites(features: ColecaoBairros['features']) {
  const b = new LngLatBounds();
  for (const { geometry: g } of features) {
    const poligonos = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    poligonos.forEach((p) => p[0].forEach((c) => b.extend(c)));
  }
  return b;
}

export default function MapaBairros({ geo, cidade, selecionado }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const css = getComputedStyle(document.documentElement);
    const cor = (nome: string) => css.getPropertyValue(nome).trim();
    const alvo = geo.features.filter((f) => f.properties.slug === selecionado);

    const mapa = new MapaGL({
      container: caixa.current!,
      style: {
        version: 8,
        sources: { bairros: { type: 'geojson', data: geo, promoteId: 'slug' } },
        layers: [
          { id: 'mar', type: 'background', paint: { 'background-color': cor('--mar') } },
          {
            id: 'areas', type: 'fill', source: 'bairros',
            paint: {
              'fill-color': ['case',
                ['==', ['get', 'slug'], selecionado ?? ''], cor('--destaque'),
                ['boolean', ['feature-state', 'sobre'], false], cor('--terra-sobre'),
                cor('--terra')],
            },
          },
          { id: 'bordas', type: 'line', source: 'bairros', paint: { 'line-color': cor('--cartao'), 'line-width': 1.2 } },
        ],
      },
      bounds: limites(alvo.length ? alvo : geo.features),
      fitBoundsOptions: { padding: alvo.length ? 80 : 20 },
      dragRotate: false,
    });
    mapa.addControl(new NavigationControl({ showCompass: false }));

    const dica = new Popup({ closeButton: false, closeOnClick: false });
    let sobre: string | undefined;
    const limpar = () => {
      if (sobre) mapa.setFeatureState({ source: 'bairros', id: sobre }, { sobre: false });
      sobre = undefined;
      dica.remove();
      mapa.getCanvas().style.cursor = '';
    };
    const propriedades = (f: MapGeoJSONFeature) => f.properties as { slug: string; nome: string };

    mapa.on('mousemove', 'areas', (e) => {
      const { slug, nome } = propriedades(e.features![0]);
      if (slug !== sobre) limpar();
      sobre = slug;
      mapa.setFeatureState({ source: 'bairros', id: slug }, { sobre: true });
      mapa.getCanvas().style.cursor = 'pointer';
      dica.setLngLat(e.lngLat).setText(nome).addTo(mapa);
    });
    mapa.on('mouseleave', 'areas', limpar);
    mapa.on('click', 'areas', (e) => router.push(`/${cidade}/${propriedades(e.features![0]).slug}`));

    return () => mapa.remove();
  }, [geo, cidade, selecionado, router]);

  return <div ref={caixa} className="mapa" role="region" aria-label="Mapa dos bairros" />;
}
