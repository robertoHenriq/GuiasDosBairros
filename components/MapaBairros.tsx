'use client';

import {
  LngLatBounds, Map as MapaGL, NavigationControl, Popup,
  type GeoJSONSource,
  type MapGeoJSONFeature,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useRouter, useSelectedLayoutSegment } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { grupoDe } from '@/lib/grupos';
import type { ColecaoBairros, ColecaoMapa, GeometriaArea } from '@/lib/tipos';
import { configurarZona, zonaDoBairro } from '@/lib/zonesConfig';
import { useGuia } from './guia/ContextoGuia';
import { registrarIcones, SEM_MARCAS, colecaoDeMarcas, conteudoDoBalao, type Marca } from './marcasMapa';

interface Props {
  geo: ColecaoBairros;
  estados: ColecaoMapa;
  cidade: string;
  cidadeNome: string;
  cidadeCodigo: string;
  cidadeUf: string;
}
type Nivel = 'brasil' | 'estado' | 'cidade' | 'bairros';

function limites(features: readonly { geometry: GeometriaArea }[]) {
  const bounds = new LngLatBounds();
  for (const { geometry } of features) {
    const poligonos = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    poligonos.forEach((poligono) => poligono[0].forEach((coordenada) => bounds.extend(coordenada)));
  }
  return bounds;
}

function urlMunicipios(uf: string) {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
  return `${basePath}/api/mapa/${encodeURIComponent(uf)}${basePath ? '.json' : ''}`;
}

/** Navega do Brasil aos estados, municípios e, quando disponíveis, aos bairros. */
export default function MapaBairros({ geo, estados, cidade, cidadeNome, cidadeCodigo, cidadeUf }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<MapaGL | null>(null);
  const municipiosRef = useRef<ColecaoMapa | null>(null);
  const estadoRef = useRef<ColecaoMapa['features'][number] | null>(null);
  const marcasRef = useRef<Marca[]>([]);
  const localizacaoAnteriorRef = useRef(false);
  const nivelRef = useRef<Nivel>('brasil');
  const pedidoRef = useRef(0);
  const zoomPendenteRef = useRef(false);
  const [mapa, setMapa] = useState<MapaGL | null>(null);
  const [navegacao, setNavegacao] = useState<{ nivel: Nivel; uf: string; estado: string; cidade: string }>({
    nivel: 'brasil', uf: '', estado: '', cidade: '',
  });
  const [erroMapa, setErroMapa] = useState('');
  const router = useRouter();
  const selecionado = useSelectedLayoutSegment() ?? '';
  const selecionadoRef = useRef(selecionado);
  selecionadoRef.current = selecionado;
  const {
    pontos, empresas, eventos, localizacao, marcadorSelecionado, marcadorParaCentralizar,
    selecionarMarcador, verNoMapa, limparCentralizacao, selecionados, zonaSelecionada,
  } = useGuia();
  const filtrandoRef = useRef(false);
  filtrandoRef.current = selecionados.size > 0 || zonaSelecionada !== null;
  const balaoRef = useRef<Popup | null>(null);
  const marcadorDoBalaoRef = useRef<string | null>(null);
  const nomeEstado = estados.features.find((f) => f.properties.id === cidadeUf)?.properties.nome ?? cidadeUf;

  const focarCidade = useCallback(async () => {
    const atual = mapaRef.current;
    if (!atual) {
      zoomPendenteRef.current = true;
      return;
    }

    const pedido = ++pedidoRef.current;
    setErroMapa('');
    try {
      let municipios = estadoRef.current?.properties.id === cidadeUf ? municipiosRef.current : null;
      if (!municipios) {
        const resposta = await fetch(urlMunicipios(cidadeUf));
        if (!resposta.ok) throw new Error(`${resposta.status} ao carregar municípios de ${cidadeUf}`);
        municipios = await resposta.json() as ColecaoMapa;
      }
      if (pedido !== pedidoRef.current) return;

      const municipio = municipios.features.find((feature) => feature.properties.id === cidadeCodigo);
      const estado = estados.features.find((feature) => feature.properties.id === cidadeUf);
      if (!municipio) throw new Error(`Município ${cidadeCodigo} não encontrado no mapa de ${cidadeUf}.`);
      if (!estado) throw new Error(`Estado ${cidadeUf} não encontrado no mapa.`);

      municipiosRef.current = municipios;
      estadoRef.current = estado;
      const css = getComputedStyle(document.documentElement);
      const cor = (nome: string) => css.getPropertyValue(nome).trim();
      (atual.getSource('administrativo') as GeoJSONSource).setData(municipios);
      atual.setLayoutProperty('admin-fill', 'visibility', 'none');
      atual.setLayoutProperty('admin-line', 'visibility', 'none');
      atual.setLayoutProperty('areas', 'visibility', 'visible');
      atual.setLayoutProperty('bordas', 'visibility', 'visible');
      atual.setPaintProperty('areas', 'fill-color', [
        'case',
        ['boolean', ['feature-state', 'sobre'], false], cor('--terra-sobre'),
        cor('--terra'),
      ]);
      nivelRef.current = 'bairros';
      atual.fitBounds(limites([municipio]), {
        padding: 56,
        duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900,
      });
      setNavegacao({ nivel: 'bairros', uf: cidadeUf, estado: nomeEstado, cidade: cidadeNome });
    } catch (erro: unknown) {
      if (pedido !== pedidoRef.current) return;
      console.error('Não foi possível aproximar o mapa da cidade:', erro);
      setErroMapa('Não foi possível aproximar o mapa da cidade. Tente novamente.');
    }
  }, [cidadeCodigo, cidadeNome, cidadeUf, estados, nomeEstado]);

  useEffect(() => {
    const aproximar = () => { void focarCidade(); };
    window.addEventListener('guia-bairros:zoom-cidade', aproximar);
    return () => window.removeEventListener('guia-bairros:zoom-cidade', aproximar);
  }, [focarCidade]);

  useEffect(() => {
    const css = getComputedStyle(document.documentElement);
    const cor = (nome: string) => css.getPropertyValue(nome).trim();
    const m = new MapaGL({
      container: caixa.current!,
      style: {
        version: 8,
        sources: {
          ruas: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors',
          },
          administrativo: { type: 'geojson', data: estados, promoteId: 'id' },
          bairros: { type: 'geojson', data: geo, promoteId: 'slug' },
          usuario: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
        },
        layers: [
          { id: 'mar', type: 'background', paint: { 'background-color': cor('--mar') } },
          { id: 'ruas', type: 'raster', source: 'ruas', paint: {
            'raster-saturation': -0.35,
            'raster-brightness-max': matchMedia('(prefers-color-scheme: dark)').matches ? 0.5 : 1,
          } },
          {
            id: 'areas', type: 'fill', source: 'bairros',
            layout: { visibility: 'none' },
            paint: { 'fill-color': cor('--terra'), 'fill-opacity': 0.6 },
          },
          { id: 'bordas', type: 'line', source: 'bairros', layout: { visibility: 'none' },
            paint: { 'line-color': cor('--cartao'), 'line-width': 1.2 } },
          { id: 'admin-fill', type: 'fill', source: 'administrativo',
            paint: { 'fill-color': cor('--terra'), 'fill-opacity': 0.55 } },
          { id: 'admin-line', type: 'line', source: 'administrativo',
            paint: { 'line-color': cor('--cartao'), 'line-width': 1.2 } },
          { id: 'usuario-halo', type: 'circle', source: 'usuario',
            paint: { 'circle-radius': 14, 'circle-color': '#1684ed', 'circle-opacity': 0.2 } },
          { id: 'usuario-ponto', type: 'circle', source: 'usuario',
            paint: { 'circle-radius': 7, 'circle-color': '#1684ed', 'circle-stroke-width': 3,
              'circle-stroke-color': '#ffffff' } },
        ],
      },
      bounds: limites(estados.features),
      fitBoundsOptions: { padding: 24 },
      dragRotate: false,
    });
    m.addControl(new NavigationControl({ showCompass: false }));

    const dica = new Popup({ closeButton: false, closeOnClick: false });
    let sobre: string | undefined;
    const limpar = (source: 'administrativo' | 'bairros' = 'administrativo') => {
      if (sobre) m.setFeatureState({ source, id: sobre }, { sobre: false });
      sobre = undefined;
      dica.remove();
      m.getCanvas().style.cursor = '';
    };
    const propriedades = (f: MapGeoJSONFeature) => f.properties as { id: string; nome: string; slug: string };

    m.on('mousemove', 'admin-fill', (e) => {
      const feature = e.features?.[0];
      if (!feature) return;
      const { id, nome } = propriedades(feature);
      if (id !== sobre) limpar();
      sobre = id;
      m.setFeatureState({ source: 'administrativo', id }, { sobre: true });
      m.getCanvas().style.cursor = 'pointer';
      dica.setLngLat(e.lngLat).setText(nome).addTo(m);
    });
    m.on('mouseleave', 'admin-fill', () => limpar());
    m.on('click', 'admin-fill', (e) => {
      const feature = e.features?.[0];
      if (!feature) return;
      const { id, nome } = propriedades(feature);

      if (nivelRef.current === 'brasil') {
        const estado = estados.features.find((f) => f.properties.id === id);
        if (!estado) return;
        const pedido = ++pedidoRef.current;
        estadoRef.current = estado;
        nivelRef.current = 'estado';
        setErroMapa('');
        setNavegacao({ nivel: 'estado', uf: id, estado: nome, cidade: '' });
        void fetch(urlMunicipios(id))
          .then(async (resposta) => {
            if (!resposta.ok) throw new Error(`${resposta.status} ao carregar municípios de ${id}`);
            return await resposta.json() as ColecaoMapa;
          })
          .then((municipios) => {
            if (pedido !== pedidoRef.current || nivelRef.current !== 'estado') return;
            municipiosRef.current = municipios;
            (m.getSource('administrativo') as GeoJSONSource).setData(municipios);
            m.fitBounds(limites(municipios.features), { padding: 36, duration: 600 });
          })
          .catch((erro: unknown) => {
            if (pedido !== pedidoRef.current) return;
            console.error('Não foi possível carregar os municípios do estado:', erro);
            nivelRef.current = 'brasil';
            estadoRef.current = null;
            setNavegacao({ nivel: 'brasil', uf: '', estado: '', cidade: '' });
            setErroMapa('Não foi possível carregar as cidades deste estado. Tente novamente.');
          });
        return;
      }

      if (nivelRef.current === 'estado') {
        const municipio = municipiosRef.current?.features.find((f) => f.properties.id === id);
        if (!municipio) return;
        nivelRef.current = 'cidade';
        m.setPaintProperty('admin-fill', 'fill-color', [
          'case',
          ['==', ['get', 'id'], id], cor('--selecao'),
          ['boolean', ['feature-state', 'sobre'], false], cor('--terra-sobre'),
          cor('--terra'),
        ]);
        m.fitBounds(limites([municipio]), { padding: 56, duration: 600 });
        if (id === cidadeCodigo) {
          limpar();
          nivelRef.current = 'bairros';
          m.setLayoutProperty('admin-fill', 'visibility', 'none');
          m.setLayoutProperty('admin-line', 'visibility', 'none');
          m.setLayoutProperty('areas', 'visibility', 'visible');
          m.setLayoutProperty('bordas', 'visibility', 'visible');
          m.setPaintProperty('areas', 'fill-color', [
            'case',
            ['boolean', ['feature-state', 'sobre'], false], cor('--terra-sobre'),
            cor('--terra'),
          ]);
          setNavegacao((atual) => ({ ...atual, nivel: 'bairros', cidade: cidadeNome }));
        } else {
          setNavegacao((atual) => ({ ...atual, nivel: 'cidade', cidade: nome }));
        }
      }
    });

    const sobreMarca = (ponto: Parameters<MapaGL['queryRenderedFeatures']>[0]) =>
      Boolean(m.getLayer('marcas') && m.queryRenderedFeatures(ponto, { layers: ['marcas'] }).length);
    m.on('mousemove', 'areas', (e) => {
      if (sobreMarca(e.point)) { limpar('bairros'); m.getCanvas().style.cursor = 'pointer'; return; }
      const feature = e.features?.[0];
      if (!feature) return;
      const { slug, nome } = propriedades(feature);
      if (slug !== sobre) limpar('bairros');
      sobre = slug;
      m.setFeatureState({ source: 'bairros', id: slug }, { sobre: true });
      m.getCanvas().style.cursor = 'pointer';
      dica.setLngLat(e.lngLat).setText(nome).addTo(m);
    });
    m.on('mouseleave', 'areas', () => limpar('bairros'));
    m.on('click', 'areas', (e) => {
      if (sobreMarca(e.point)) return; // o clique foi num marcador: não troca de página
      const feature = e.features?.[0];
      if (feature) router.push(`/${cidade}/${propriedades(feature).slug}`);
    });
    m.once('load', () => {
      registrarIcones(m, caixa.current!);
      m.addSource('marcas', { type: 'geojson', data: SEM_MARCAS });
      m.addLayer({
        id: 'marcas', type: 'symbol', source: 'marcas',
        layout: {
          'icon-image': ['get', 'icone'], 'icon-allow-overlap': true,
          'icon-size': ['case',
            ['==', ['get', 'destaque'], true], 1.55,
            ['boolean', ['get', 'selecionado'], false], 1.45,
            ['==', ['get', 'tipo'], 'evento'], 1.15,
            1,
          ],
        },
      });
      m.on('mouseenter', 'marcas', (e) => {
        m.getCanvas().style.cursor = 'pointer';
        const marca = e.features?.[0]?.properties as Marca | undefined;
        if (marca) selecionarMarcador(marca.mapId);
      });
      m.on('mouseleave', 'marcas', () => { m.getCanvas().style.cursor = ''; });
      m.on('click', 'marcas', (e) => {
        const marca = e.features?.[0]?.properties as Marca | undefined;
        if (!marca) return;
        selecionarMarcador(marca.mapId);
        verNoMapa(marca.mapId);
        balaoRef.current?.remove();
        marcadorDoBalaoRef.current = marca.mapId;
        balaoRef.current = new Popup({ offset: 14 })
          .setLngLat([marca.lon, marca.lat])
          .setDOMContent(conteudoDoBalao(
            marca,
            () => router.push(`/${cidade}/${marca.bairro}#${marca.id}`),
            () => router.push(`/${cidade}/eventos`),
          ))
          .addTo(m);
      });
      mapaRef.current = m;
      setMapa(m);
      const segmentoAtual = selecionadoRef.current;
      const paginaDaCidade = !segmentoAtual || segmentoAtual === 'locais' || segmentoAtual === 'eventos';
      if (zoomPendenteRef.current || paginaDaCidade || ['#bairros', '#destaques'].includes(window.location.hash)) {
        zoomPendenteRef.current = false;
        void focarCidade();
      }
    });

    return () => {
      ++pedidoRef.current;
      mapaRef.current = null;
      setMapa(null);
      m.remove();
    };
  }, [geo, estados, cidade, focarCidade, router, selecionarMarcador]);

  useEffect(() => {
    if (!mapa) return;
    const css = getComputedStyle(document.documentElement);
    const cor = (nome: string) => css.getPropertyValue(nome).trim();
    const visibilidade = (camada: string, mostrar: boolean) =>
      mapa.setLayoutProperty(camada, 'visibility', mostrar ? 'visible' : 'none');

    if (selecionado) {
      nivelRef.current = 'bairros';
      setNavegacao({ nivel: 'bairros', uf: cidadeUf, estado: nomeEstado, cidade: cidadeNome });
      visibilidade('admin-fill', false);
      visibilidade('admin-line', false);
      visibilidade('areas', true);
      visibilidade('bordas', true);
      mapa.setPaintProperty('areas', 'fill-color', ['case',
        ['==', ['get', 'slug'], selecionado], cor('--selecao'),
        ['boolean', ['feature-state', 'sobre'], false], cor('--terra-sobre'),
        cor('--terra')]);
      const alvo = geo.features.filter((f) => f.properties.slug === selecionado);
      const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
      mapa.fitBounds(limites(alvo.length ? alvo : geo.features),
        { padding: alvo.length ? 60 : 20, duration: semMovimento ? 0 : 600 });
      return;
    }

    if (nivelRef.current === 'bairros' && filtrandoRef.current) {
      void focarCidade();
      return;
    }

    if (nivelRef.current === 'bairros') {
      nivelRef.current = 'brasil';
      (mapa.getSource('administrativo') as GeoJSONSource).setData(estados);
      visibilidade('areas', false);
      visibilidade('bordas', false);
      visibilidade('admin-fill', true);
      visibilidade('admin-line', true);
      mapa.setPaintProperty('admin-fill', 'fill-color', cor('--terra'));
      mapa.fitBounds(limites(estados.features), { padding: 24, duration: 0 });
      setNavegacao({ nivel: 'brasil', uf: '', estado: '', cidade: '' });
    }
  }, [mapa, selecionado, geo, estados, focarCidade, cidadeNome, cidadeUf, nomeEstado]);

  // escolheu uma categoria olhando o Brasil ou o estado: aproxima da cidade
  useEffect(() => {
    if ((selecionados.size || zonaSelecionada) && !selecionado && nivelRef.current !== 'bairros') void focarCidade();
  }, [selecionados, zonaSelecionada, selecionado, focarCidade]);

  useEffect(() => {
    if (!mapa || navegacao.nivel !== 'bairros') return;
    const css = getComputedStyle(document.documentElement);
    const cor = (nome: string) => css.getPropertyValue(nome).trim();
    const zona = zonaSelecionada ? configurarZona(zonaSelecionada) : null;
    const bairrosZona = zona
      ? geo.features.filter((feature) => zonaDoBairro(feature.properties.slug, feature.properties.nome) === zona.id)
        .map((feature) => feature.properties.slug)
      : [];
    const bairroAberto = geo.features.some((feature) => feature.properties.slug === selecionado) ? selecionado : '';
    const membros = ['in', ['get', 'slug'], ['literal', bairrosZona]];
    const corArea = ['case',
      ['==', ['get', 'slug'], bairroAberto], cor('--selecao'),
      ['boolean', ['feature-state', 'sobre'], false], cor('--terra-sobre'),
      ...(zona && bairrosZona.length ? [membros, zona.cor] : []),
      cor('--terra'),
    ];
    const corBorda = zona && bairrosZona.length
      ? ['case', membros, zona.cor, cor('--cartao')]
      : cor('--cartao');
    mapa.setPaintProperty('areas', 'fill-color', corArea);
    mapa.setPaintProperty('bordas', 'line-color', corBorda);
    mapa.setPaintProperty('bordas', 'line-width', zona && bairrosZona.length
      ? ['case', membros, 2, 1.2]
      : 1.2);
  }, [mapa, navegacao.nivel, zonaSelecionada, geo, selecionado]);

  useEffect(() => {
    if (!mapa) return;
    const dados = localizacao
      ? { type: 'FeatureCollection' as const, features: [{
        type: 'Feature' as const, properties: {},
        geometry: { type: 'Point' as const, coordinates: [localizacao.lon, localizacao.lat] as [number, number] },
      }] }
      : { type: 'FeatureCollection' as const, features: [] };
    (mapa.getSource('usuario') as GeoJSONSource).setData(dados);
    if (localizacao && !localizacaoAnteriorRef.current) {
      mapa.flyTo({
        center: [localizacao.lon, localizacao.lat],
        zoom: Math.max(mapa.getZoom(), 16),
      });
    }
    localizacaoAnteriorRef.current = Boolean(localizacao);
  }, [mapa, localizacao]);

  /*
   * Sem filtro: só os lugares do bairro aberto.
   * Com filtro: lugares e empresas das categorias marcadas (na cidade ou no bairro aberto).
   */
  useEffect(() => {
    if (!mapa) return;
    const marcas: Marca[] = [];
    if (navegacao.nivel === 'bairros') {
      const temFiltro = selecionados.size > 0 || zonaSelecionada !== null;
      const todaCidade = !selecionado || selecionado === 'locais' || selecionado === 'eventos';
      const cabe = (item: { bairro: string; grupo: string; zona?: string }) => {
        const zona = 'zona' in item ? item.zona : zonaDoBairro(item.bairro);
        const bairroCompativel = !selecionado || item.bairro === selecionado
          || selecionado === 'locais' || selecionado === 'eventos';
        return (!selecionados.size || selecionados.has(item.grupo))
          && (!zonaSelecionada || zona === zonaSelecionada)
          && bairroCompativel
          && (temFiltro || todaCidade || item.bairro === selecionado);
      };
      for (const p of pontos) if (cabe(p)) {
        marcas.push({ ...p, mapId: `lugar-${p.id}`, tipo: 'lugar' });
      }
      if (temFiltro || todaCidade || Boolean(selecionado)) {
        for (const e of empresas) {
          if (cabe(e)) marcas.push({ id: e.id, mapId: `empresa-${e.id}`, bairro: e.bairro, nome: e.nome,
            lat: e.lat, lon: e.lon, categoria: e.categoria, grupo: e.grupo, tipo: 'empresa',
            destaque: e.isFeatured });
        }
      }
      for (const evento of eventos) {
        const grupo = grupoDe(evento.categoria);
        const bairroCompativel = todaCidade || evento.bairro === selecionado;
        if (evento.lat == null || evento.lon == null || !bairroCompativel
          || (selecionados.size > 0 && !selecionados.has(grupo))
          || (zonaSelecionada && zonaDoBairro(evento.bairro) !== zonaSelecionada)) continue;
        marcas.push({
          id: String(evento.id), mapId: `evento-${evento.id}`, bairro: evento.bairro, nome: evento.nome,
          categoria: evento.categoria, grupo, lat: evento.lat, lon: evento.lon, inicio: evento.inicio, tipo: 'evento',
        });
      }
    }
    if (marcadorDoBalaoRef.current && !marcas.some((marca) => marca.mapId === marcadorDoBalaoRef.current)) {
      balaoRef.current?.remove();
      balaoRef.current = null;
      marcadorDoBalaoRef.current = null;
    }
    marcasRef.current = marcas.map((marca) => ({
      ...marca, selecionado: marca.mapId === marcadorSelecionado,
    }));
    (mapa.getSource('marcas') as GeoJSONSource).setData(colecaoDeMarcas(marcasRef.current));
    // para leitores de tela e testes: quantos endereços estão desenhados
    caixa.current!.dataset.marcas = String(marcas.length);
  }, [mapa, navegacao.nivel, selecionado, selecionados, zonaSelecionada, pontos, empresas, eventos,
    marcadorSelecionado]);

  useEffect(() => {
    if (!mapa || !mapa.getSource('marcas')) return;
    marcasRef.current = marcasRef.current.map((marca) => ({
      ...marca, selecionado: marca.mapId === marcadorSelecionado,
    }));
    (mapa.getSource('marcas') as GeoJSONSource).setData(colecaoDeMarcas(marcasRef.current));
  }, [mapa, marcadorSelecionado]);

  useEffect(() => {
    if (!mapa || !marcadorParaCentralizar) return;
    
    const marca = marcasRef.current.find((item) => item.mapId === marcadorParaCentralizar);
    
    // Se o marcador não está carregado no mapa, precisamos garantir que ele seja adicionado
    // Isso acontece quando o mapa está em outro nível de zoom ou o filtro está ativo
    if (!marca) {
      // Se não estamos no nível de bairros, vamos para lá primeiro
      if (nivelRef.current !== 'bairros') {
        void focarCidade();
      }
      // O marcador será adicionado no próximo ciclo quando os filtros forem reaplicados
      // O limparCentralizacao será chamado no próximo effect cycle
      return;
    }
    
    // Se o marcador está visível, faz zoom para ele
    mapa.flyTo({ center: [marca.lon, marca.lat], zoom: Math.max(mapa.getZoom(), 17) });
    caixa.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    limparCentralizacao();
  }, [mapa, marcadorParaCentralizar, limparCentralizacao, focarCidade, nivelRef.current]);

  function mostrarBrasil() {
    const atual = mapaRef.current;
    if (!atual) return;
    ++pedidoRef.current;
    municipiosRef.current = null;
    estadoRef.current = null;
    nivelRef.current = 'brasil';
    setErroMapa('');
    (atual.getSource('administrativo') as GeoJSONSource).setData(estados);
    atual.setLayoutProperty('areas', 'visibility', 'none');
    atual.setLayoutProperty('bordas', 'visibility', 'none');
    atual.setLayoutProperty('admin-fill', 'visibility', 'visible');
    atual.setLayoutProperty('admin-line', 'visibility', 'visible');
    atual.fitBounds(limites(estados.features), { padding: 24, duration: 500 });
    setNavegacao({ nivel: 'brasil', uf: '', estado: '', cidade: '' });
  }

  async function mostrarEstado() {
    const atual = mapaRef.current;
    if (!atual) return;
    let municipios = municipiosRef.current;
    let estado = estadoRef.current;
    if (!municipios || !estado) {
      try {
        const resposta = await fetch(urlMunicipios(cidadeUf));
        if (!resposta.ok) throw new Error(`${resposta.status} ao carregar municípios de ${cidadeUf}`);
        municipios = await resposta.json() as ColecaoMapa;
        estado = estados.features.find((f) => f.properties.id === cidadeUf) ?? null;
        if (!estado) throw new Error(`Estado ${cidadeUf} não encontrado no mapa.`);
        municipiosRef.current = municipios;
        estadoRef.current = estado;
      } catch (erro: unknown) {
        console.error('Não foi possível carregar os municípios do estado:', erro);
        setErroMapa('Não foi possível carregar as cidades deste estado. Tente novamente.');
        return;
      }
    }
    ++pedidoRef.current;
    nivelRef.current = 'estado';
    (atual.getSource('administrativo') as GeoJSONSource).setData(municipios);
    atual.setLayoutProperty('areas', 'visibility', 'none');
    atual.setLayoutProperty('bordas', 'visibility', 'none');
    atual.setLayoutProperty('admin-fill', 'visibility', 'visible');
    atual.setLayoutProperty('admin-line', 'visibility', 'visible');
    atual.setPaintProperty('admin-fill', 'fill-color', [
      'case',
      ['boolean', ['feature-state', 'sobre'], false], getComputedStyle(document.documentElement).getPropertyValue('--terra-sobre').trim(),
      getComputedStyle(document.documentElement).getPropertyValue('--terra').trim(),
    ]);
    atual.fitBounds(limites([estado]), { padding: 36, duration: 500 });
    setNavegacao({ nivel: 'estado', uf: cidadeUf, estado: nomeEstado, cidade: '' });
    setErroMapa('');
  }

  return (
    <div className="mapa-caixa">
      <div className="mapa-navegacao" aria-label="Navegação do mapa">
        {navegacao.nivel !== 'brasil' && <button type="button" onClick={mostrarBrasil}>Brasil</button>}
        {(navegacao.nivel === 'cidade' || navegacao.nivel === 'bairros') &&
          <button type="button" onClick={() => { void mostrarEstado(); }}>{navegacao.estado || cidadeUf}</button>}
        <span>{navegacao.nivel === 'brasil' ? 'Brasil' :
          navegacao.nivel === 'cidade' || navegacao.nivel === 'bairros' ? navegacao.cidade : navegacao.estado}</span>
      </div>
      <div ref={caixa} className="mapa" role="region" aria-label="Mapa do Brasil, estados e municípios" />
      {erroMapa && <p className="mapa-erro" role="alert">{erroMapa}</p>}
      <p className="mapa-instrucao">
        {navegacao.nivel === 'brasil' ? 'Clique em um estado para aproximar' :
          navegacao.nivel === 'estado' ? `Clique em um município de ${navegacao.estado}` :
            navegacao.nivel === 'cidade' ? 'Ainda não temos os bairros deste município' :
              'Clique em um bairro para abrir os detalhes'}
      </p>
      {!mapa && <div className="esqueleto sobre-mapa" aria-hidden="true" />}
    </div>
  );
}
