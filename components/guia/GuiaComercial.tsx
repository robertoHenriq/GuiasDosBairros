'use client';

import Link from 'next/link';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { normalizar } from '@/lib/texto';
import type { ColecaoBairros, NormalizedCompany } from '@/lib/tipos';
import { mesclar } from '@/services/mergeService';
import { buscarEmpresasExternas } from '@/services/placesService';
import CartaoEmpresa from './CartaoEmpresa';
import './guia.css';

const PLURAL: Record<string, string> = {
  Farmácia: 'Farmácias', Restaurante: 'Restaurantes', Oficina: 'Oficinas', Mercado: 'Supermercados',
  Padaria: 'Padarias', Hotel: 'Hotéis', Loja: 'Lojas', Serviços: 'Serviços', Outro: 'Outros',
};
const FIXAS = ['Farmácia', 'Restaurante', 'Oficina', 'Mercado'];
const POR_VEZ = 12;

interface Props {
  cidade: string; geo: ColecaoBairros; parceiros: NormalizedCompany[];
  bairro?: string;
  /** Página sem mapa: pode mostrar o Google (os termos dele proíbem outro mapa junto). */
  comGoogle?: boolean;
}

export default function GuiaComercial({ cidade, geo, parceiros, bairro, comGoogle = false }: Props) {
  const [externas, setExternas] = useState<{ osm: NormalizedCompany[]; google: NormalizedCompany[] }>();
  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState('');
  const [limite, setLimite] = useState(POR_VEZ);
  const palavras = normalizar(useDeferredValue(busca)).split(/\s+/).filter(Boolean);

  useEffect(() => {
    let vivo = true;
    void buscarEmpresasExternas(cidade, geo, comGoogle).then((r) => { if (vivo) setExternas(r); });
    return () => { vivo = false; };
  }, [cidade, geo, comGoogle]);

  const areas = useMemo(() => new Map(geo.features.map((f) => [f.properties.slug, f])), [geo]);
  // parceiros primeiro; Google (se ligado) e OpenStreetMap completam
  const empresas = useMemo(() => mesclar(mesclar(parceiros, externas?.google ?? []), externas?.osm ?? [])
    .map((e) => ({
      ...e,
      busca: normalizar([e.nome, e.categoria, e.descricao, areas.get(e.bairro)?.properties.nome, ...(e.palavrasChave ?? [])].join(' ')),
    })), [parceiros, externas, areas]);

  const carregando = !externas;

  const doLugar = bairro ? empresas.filter((e) => e.bairro === bairro) : empresas;
  const achadas = doLugar.filter((e) =>
    (!categoria || e.categoria === categoria) && palavras.every((p) => e.busca.includes(p)));
  const categorias = [...new Set([...FIXAS, ...doLugar.map((e) => e.categoria)])];

  return (
    <section id="empresas" className="guia" aria-labelledby="guia-titulo">
      <header>
        <span className="secao-etiqueta">Guia comercial</span>
        <h2 id="guia-titulo">{bairro ? 'Empresas neste bairro' : 'Empresas locais'}</h2>
        {!comGoogle && process.env.NEXT_PUBLIC_GOOGLE_PLACES === '1' && (
          <p><Link href={`/empresas/${cidade}`}>Ver com fotos e avaliações do Google →</Link></p>
        )}
      </header>

      <input type="search" value={busca} placeholder="Buscar por nome, categoria ou palavra-chave"
        aria-label="Buscar empresas" onChange={(e) => { setBusca(e.target.value); setLimite(POR_VEZ); }} />
      <div className="guia-chips" role="group" aria-label="Filtrar por categoria">
        {['', ...categorias].map((c) => (
          <button key={c} type="button" aria-pressed={c === categoria}
            onClick={() => { setCategoria(c); setLimite(POR_VEZ); }}>
            {c ? PLURAL[c] ?? c : 'Todos'}
          </button>
        ))}
      </div>

      <p className="guia-total" role="status">
        {carregando ? 'Buscando empresas…' : achadas.length === 1 ? '1 empresa' : `${achadas.length} empresas`}
      </p>
      {achadas.length || carregando ? (
        <ul className="guia-grade" aria-busy={carregando}>
          {achadas.slice(0, limite).map((e) => (
            <CartaoEmpresa key={e.id} empresa={e} area={comGoogle ? undefined : areas.get(e.bairro)?.geometry}
              bairroNome={areas.get(e.bairro)?.properties.nome ?? e.bairro} />
          ))}
          {carregando && [1, 2, 3].map((n) => (
            <li key={`esqueleto-${n}`} className="cartao-empresa" aria-hidden="true">
              <div className="empresa-foto esqueleto" />
              <div className="empresa-corpo">
                <div className="esqueleto linha titulo" /><div className="esqueleto linha" /><div className="esqueleto linha" />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="estado-vazio">
          <strong>Nenhuma empresa encontrada</strong>
          <p>Tente outra palavra ou categoria.</p>
        </div>
      )}
      {achadas.length > limite && (
        <button type="button" className="guia-mais" onClick={() => setLimite(limite + POR_VEZ)}>Mostrar mais</button>
      )}
      {achadas.some((e) => e.fonte === 'osm') && (
        <p className="guia-atribuicao">
          Dados © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">contribuidores do OpenStreetMap</a> (ODbL).
          Confirme horários e contatos com o estabelecimento.
        </p>
      )}
    </section>
  );
}
