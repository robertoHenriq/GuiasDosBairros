'use client';

import Link from 'next/link';
import { useDeferredValue, useEffect, useState } from 'react';
import { normalizar } from '@/lib/texto';
import { GRUPOS, grupoDe } from '@/lib/grupos';
import BotoesCategoria from './BotoesCategoria';
import CartaoEmpresa from './CartaoEmpresa';
import { useGuia } from './ContextoGuia';
import './guia.css';

const FIXAS = ['Farmácia', 'Restaurante', 'Oficina', 'Mercado'].map(grupoDe);
const POR_VEZ = 12;

export default function GuiaComercial({ bairro }: { bairro?: string }) {
  const { cidade, geo, comGoogle, empresas, carregando, selecionados, limpar } = useGuia();
  const [busca, setBusca] = useState('');
  const [limite, setLimite] = useState(POR_VEZ);
  const palavras = normalizar(useDeferredValue(busca)).split(/\s+/).filter(Boolean);
  useEffect(() => setLimite(POR_VEZ), [selecionados]);

  const areas = new Map(geo.features.map((f) => [f.properties.slug, f]));
  const doLugar = bairro ? empresas.filter((e) => e.bairro === bairro) : empresas;
  const achadas = doLugar.filter((e) =>
    (!selecionados.size || selecionados.has(e.grupo)) && palavras.every((p) => e.busca.includes(p)));

  const contagem = new Map<string, number>();
  for (const e of doLugar) contagem.set(e.grupo, (contagem.get(e.grupo) ?? 0) + 1);
  const grupos = GRUPOS.map((g) => g.id).filter((g) => FIXAS.includes(g) || contagem.has(g));
  // marcou só praças, igrejas etc.: a lista de empresas fica vazia de propósito
  const soLugares = selecionados.size > 0 && ![...selecionados].some((g) => grupos.includes(g));

  return (
    <section id="empresas" className="guia" aria-labelledby="guia-titulo">
      <header>
        <span className="secao-etiqueta">Comércio e serviços</span>
        <h2 id="guia-titulo">{bairro ? 'Quem atende neste bairro' : 'Quem atende por aqui'}</h2>
        {!comGoogle && process.env.NEXT_PUBLIC_GOOGLE_PLACES === '1' && (
          <p><Link href={`/empresas/${cidade}`}>Abrir com fotos e notas do Google</Link></p>
        )}
      </header>

      <input type="search" value={busca} placeholder="Nome, tipo ou o que você precisa"
        aria-label="Buscar empresas" onChange={(e) => { setBusca(e.target.value); setLimite(POR_VEZ); }} />
      <BotoesCategoria grupos={grupos} contagem={contagem} rotulo="Filtrar empresas por categoria" />

      <p className="guia-total" role="status">
        {carregando ? 'Procurando empresas…' : achadas.length === 1 ? '1 empresa' : `${achadas.length} empresas`}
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
          {soLugares ? (<>
            <strong>O filtro está só em lugares</strong>
            <p><button type="button" onClick={limpar}>Mostrar as empresas</button></p>
          </>) : (<>
            <strong>Ninguém com esse nome ou tipo</strong>
            <p>Tente uma palavra mais curta ou marque outra categoria.</p>
          </>)}
        </div>
      )}
      {achadas.length > limite && (
        <button type="button" className="guia-mais" onClick={() => setLimite(limite + POR_VEZ)}>Ver mais empresas</button>
      )}
      {achadas.some((e) => e.fonte === 'osm') && (
        <p className="guia-atribuicao">
          Dados © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">contribuidores do OpenStreetMap</a> (ODbL).
          Ligue antes para confirmar o horário.
        </p>
      )}
    </section>
  );
}
