'use client';

/**
 * Estado compartilhado entre mapa, botões de categoria e listas:
 * o que o visitante escolheu ver e as empresas já carregadas (uma busca só para todos).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { grupoDe } from '@/lib/grupos';
import { normalizar } from '@/lib/texto';
import { zonaDoBairro, type ZoneId } from '@/lib/zonesConfig';
import type { ColecaoBairros, NormalizedCompany, Ponto } from '@/lib/tipos';
import { mesclar } from '@/services/mergeService';
import { buscarEmpresasExternas } from '@/services/placesService';

export type PontoDoMapa = Pick<Ponto, 'id' | 'bairro' | 'nome' | 'lat' | 'lon' | 'categoria'>;
export type EmpresaComBusca = NormalizedCompany & { busca: string; grupo: string };

interface Guia {
  cidade: string;
  geo: ColecaoBairros;
  comGoogle: boolean;
  pontos: (PontoDoMapa & { grupo: string })[];
  empresas: EmpresaComBusca[];
  carregando: boolean;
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

export default function ProvedorGuia({ cidade, geo, parceiros, pontos = [], comGoogle = false, children }: {
  cidade: string; geo: ColecaoBairros; parceiros: NormalizedCompany[]; pontos?: PontoDoMapa[];
  /** Só em página sem mapa: os termos do Google proíbem outro mapa junto. */
  comGoogle?: boolean;
  children: React.ReactNode;
}) {
  const [externas, setExternas] = useState<{ osm: NormalizedCompany[]; google: NormalizedCompany[] }>();
  const [selecionados, setSelecionados] = useState<ReadonlySet<string>>(new Set());
  const [zonaSelecionada, selecionarZona] = useState<ZoneId | null>(null);

  useEffect(() => {
    let vivo = true;
    void buscarEmpresasExternas(cidade, geo, comGoogle).then((r) => { if (vivo) setExternas(r); });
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

  const valor = useMemo(() => ({
    cidade, geo, comGoogle, pontos: lugares, empresas, carregando: !externas, selecionados, alternar, limpar,
    zonaSelecionada, selecionarZona,
  }), [cidade, geo, comGoogle, lugares, empresas, externas, selecionados, alternar, limpar, zonaSelecionada]);

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
