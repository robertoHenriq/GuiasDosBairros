'use client';

/**
 * Estado compartilhado entre mapa, botões de categoria e listas:
 * o que o visitante escolheu ver e as empresas já carregadas (uma busca só para todos).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { grupoDe } from '@/lib/grupos';
import { normalizar } from '@/lib/texto';
import { zonaDoBairro, type ZoneId } from '@/lib/zonesConfig';
import type { ColecaoBairros, EventoLocal, NormalizedCompany, Ponto } from '@/lib/tipos';
import { mesclar } from '@/services/mergeService';
import { buscarEmpresasExternas } from '@/services/placesService';

export type PontoDoMapa = Pick<Ponto, 'id' | 'bairro' | 'nome' | 'lat' | 'lon' | 'categoria'>;
export type EmpresaComBusca = NormalizedCompany & { busca: string; grupo: string };
export interface CoordenadasUsuario { lat: number; lon: number; }

interface Guia {
  cidade: string;
  geo: ColecaoBairros;
  comGoogle: boolean;
  pontos: (PontoDoMapa & { grupo: string })[];
  empresas: EmpresaComBusca[];
  eventos: EventoLocal[];
  carregando: boolean;
  localizacao: CoordenadasUsuario | null;
  localizacaoAtiva: boolean;
  erroLocalizacao: string;
  obterLocalizacao: () => void;
  pararLocalizacao: () => void;
  marcadorSelecionado: string | null;
  selecionarMarcador: (id: string | null) => void;
  marcadorParaCentralizar: string | null;
  verNoMapa: (id: string) => void;
  limparCentralizacao: () => void;
  /** Grupos marcados. Vazio = sem filtro. */
  selecionados: ReadonlySet<string>;
  alternar: (grupo: string) => void;
  limpar: () => void;
  zonaSelecionada: ZoneId | null;
  selecionarZona: (zona: ZoneId | null) => void;
}

const Contexto = createContext<Guia | null>(null);

export function useGuia() {
  const guia = useContext(Contexto);
  if (!guia) throw new Error('useGuia precisa de <ProvedorGuia>');
  return guia;
}

export default function ProvedorGuia({ cidade, geo, parceiros, pontos = [], eventos = [], comGoogle = false, children }: {
  cidade: string; geo: ColecaoBairros; parceiros: NormalizedCompany[]; pontos?: PontoDoMapa[];
  /** Só em página sem mapa: os termos do Google proíbem outro mapa junto. */
  comGoogle?: boolean; eventos?: EventoLocal[];
  children: React.ReactNode;
}) {
  const [externas, setExternas] = useState<{ osm: NormalizedCompany[]; google: NormalizedCompany[] } | null>(null);
  const [selecionados, setSelecionados] = useState<ReadonlySet<string>>(new Set());
  const [zonaSelecionada, selecionarZona] = useState<ZoneId | null>(null);
  const [localizacao, setLocalizacao] = useState<CoordenadasUsuario | null>(null);
  const [localizacaoAtiva, setLocalizacaoAtiva] = useState(false);
  const [erroLocalizacao, setErroLocalizacao] = useState('');
  const [marcadorSelecionado, selecionarMarcador] = useState<string | null>(null);
  const [marcadorParaCentralizar, setMarcadorParaCentralizar] = useState<string | null>(null);
  const observadorLocalizacao = useRef<number | null>(null);

  useEffect(() => {
    let vivo = true;
    void buscarEmpresasExternas(cidade, geo, comGoogle)
      .then((r) => { if (vivo) setExternas(r); })
      .catch((erro) => {
        if (vivo) {
          console.error('Não foi possível carregar empresas externas:', erro);
          setExternas({ osm: [], google: [] });
        }
      });
    return () => { vivo = false; };
  }, [cidade, geo, comGoogle]);

  // parceiros primeiro; Google (se ligado) e OpenStreetMap completam
  const empresas = useMemo(() => {
    const nomes = new Map(geo.features.map((f) => [f.properties.slug, f.properties.nome]));
    return mesclar(mesclar(parceiros, externas?.google ?? []), externas?.osm ?? []).map((e) => ({
      ...e,
      grupo: grupoDe(e.categoria),
      zona: zonaDoBairro(e.bairro, nomes.get(e.bairro)) ?? undefined,
      busca: normalizar([e.nome, e.categoria, e.descricao, nomes.get(e.bairro), ...(e.palavrasChave ?? [])].join(' ')),
    }));
  }, [geo, parceiros, externas]);

  const lugares = useMemo(() => pontos.map((p) => ({ ...p, grupo: grupoDe(p.categoria) })), [pontos]);

  const alternar = useCallback((grupo: string) => setSelecionados((atual) => {
    const novo = new Set(atual);
    if (!novo.delete(grupo)) novo.add(grupo);
    return novo;
  }), []);
  const limpar = useCallback(() => setSelecionados(new Set()), []);
  const verNoMapa = useCallback((id: string) => {
    selecionarMarcador(id);
    setMarcadorParaCentralizar(id);
  }, []);
  const limparCentralizacao = useCallback(() => setMarcadorParaCentralizar(null), []);
  const pararLocalizacao = useCallback(() => {
    if (observadorLocalizacao.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(observadorLocalizacao.current);
    }
    observadorLocalizacao.current = null;
    setLocalizacaoAtiva(false);
    setLocalizacao(null);
    setErroLocalizacao('');
  }, []);
  const obterLocalizacao = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setErroLocalizacao('Este dispositivo não oferece localização. Você ainda pode explorar pelo mapa.');
      return;
    }
    if (observadorLocalizacao.current !== null) return;
    setErroLocalizacao('');
    setLocalizacaoAtiva(true);
    observadorLocalizacao.current = navigator.geolocation.watchPosition(
      ({ coords }) => setLocalizacao({ lat: coords.latitude, lon: coords.longitude }),
      (erro) => {
        setErroLocalizacao(erro.code === erro.PERMISSION_DENIED
          ? 'A localização foi bloqueada. Você pode continuar explorando pelo mapa.'
          : erro.code === erro.TIMEOUT
            ? 'Não foi possível obter sua localização a tempo. Tente novamente.'
            : 'Não foi possível acessar sua localização. Você pode continuar pelo mapa.');
        if (observadorLocalizacao.current !== null) {
          navigator.geolocation.clearWatch(observadorLocalizacao.current);
          observadorLocalizacao.current = null;
        }
        setLocalizacaoAtiva(false);
      },
      { enableHighAccuracy: false, maximumAge: 30_000, timeout: 15_000 },
    );
  }, []);
  useEffect(() => () => {
    if (observadorLocalizacao.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(observadorLocalizacao.current);
    }
  }, []);

  const valor = useMemo(() => ({
    cidade, geo, comGoogle, pontos: lugares, empresas, eventos, carregando: !externas,
    localizacao, localizacaoAtiva, erroLocalizacao, obterLocalizacao, pararLocalizacao,
    marcadorSelecionado, selecionarMarcador, marcadorParaCentralizar, verNoMapa, limparCentralizacao,
    selecionados, alternar, limpar,
    zonaSelecionada, selecionarZona,
  }), [cidade, geo, comGoogle, lugares, empresas, eventos, externas, localizacao, localizacaoAtiva,
    erroLocalizacao, obterLocalizacao, pararLocalizacao, marcadorSelecionado, selecionados,
    marcadorParaCentralizar, verNoMapa, limparCentralizacao, alternar, limpar, zonaSelecionada]);

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
