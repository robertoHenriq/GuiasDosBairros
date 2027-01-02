'use client';

import { Map as MapaGL, Marker, NavigationControl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef } from 'react';

interface Props {
  valor: string;
  aoAlterar: (coordenadas: string) => void;
}

function lerCoordenadas(valor: string): [number, number] | null {
  const partes = valor.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (!partes) return null;
  const lat = Number(partes[1]);
  const lon = Number(partes[2]);
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
  return [lon, lat];
}

const formatar = (lat: number, lon: number) => `${lat.toFixed(6)}, ${lon.toFixed(6)}`;

export default function SeletorLocalizacao({ valor, aoAlterar }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<MapaGL | null>(null);
  const marcadorRef = useRef<Marker | null>(null);
  const alterarRef = useRef(aoAlterar);

  useEffect(() => { alterarRef.current = aoAlterar; }, [aoAlterar]);

  useEffect(() => {
    const inicial = lerCoordenadas(valor);
    const mapa = new MapaGL({
      container: caixa.current!,
      center: inicial ?? [-34.87, -7.12],
      zoom: inicial ? 17 : 12,
      style: {
        version: 8,
        sources: {
          ruas: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors',
          },
        },
        layers: [{ id: 'ruas', type: 'raster', source: 'ruas' }],
      },
      dragRotate: false,
      dragPan: false,
      scrollZoom: false,
      boxZoom: false,
      keyboard: false,
    });
    mapa.addControl(new NavigationControl({ showCompass: false }));
    mapaRef.current = mapa;

    const posicionar = (coordenadas: [number, number]) => {
      if (!marcadorRef.current) {
        const marcador = new Marker({ color: '#1d4e9e', draggable: true })
          .setLngLat(coordenadas)
          .addTo(mapa);
        marcador.on('dragend', () => {
          const ponto = marcadorRef.current?.getLngLat();
          if (ponto) alterarRef.current(formatar(ponto.lat, ponto.lng));
        });
        marcadorRef.current = marcador;
      } else {
        marcadorRef.current.setLngLat(coordenadas);
      }
    };

    if (inicial) posicionar(inicial);
    mapa.on('click', (evento) => {
      const coordenadas: [number, number] = [evento.lngLat.lng, evento.lngLat.lat];
      posicionar(coordenadas);
      alterarRef.current(formatar(evento.lngLat.lat, evento.lngLat.lng));
    });

    return () => {
      marcadorRef.current?.remove();
      marcadorRef.current = null;
      mapaRef.current = null;
      mapa.remove();
    };
  }, []);

  useEffect(() => {
    const coordenadas = lerCoordenadas(valor);
    const mapa = mapaRef.current;
    if (!coordenadas || !mapa) return;
    if (!marcadorRef.current) {
      const marcador = new Marker({ color: '#1d4e9e', draggable: true })
        .setLngLat(coordenadas)
        .addTo(mapa);
      marcador.on('dragend', () => {
        const ponto = marcadorRef.current?.getLngLat();
        if (ponto) alterarRef.current(formatar(ponto.lat, ponto.lng));
      });
      marcadorRef.current = marcador;
    } else {
      // Atualizar posição do marcador existente e fazer zoom suave
      marcadorRef.current.setLngLat(coordenadas);
      // Só fazer zoom se o marcador não estiver visível na viewport atual
      const bounds = mapa.getBounds();
      if (!bounds.contains(coordenadas)) {
        mapa.flyTo({ center: coordenadas, zoom: Math.max(mapa.getZoom(), 17) });
      }
    }
  }, [valor]);

  return (
    <div className="seletor-localizacao">
      <p>Clique no mapa ou arraste o marcador para definir o ponto de referência.</p>
      <div ref={caixa} className="mapa-ponto" role="region" aria-label="Escolha a localização do ponto" />
    </div>
  );
}
