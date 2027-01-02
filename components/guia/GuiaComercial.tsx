'use client';

import Link from 'next/link';
import { useDeferredValue, useEffect, useState } from 'react';
import { normalizar } from '@/lib/texto';
import { GRUPOS, grupoDe } from '@/lib/grupos';
import { configurarZona, type ZoneId } from '@/lib/zonesConfig';
import { distanciaEmKm } from '@/lib/distancia';
import BotoesZona from './BotoesZona';
import BotoesCategoria from './BotoesCategoria';
import CartaoEmpresa from './CartaoEmpresa';
import ControleLocalizacao from './ControleLocalizacao';
import { useGuia } from './ContextoGuia';
import './guia.css';

const FIXAS = ['Farmácia', 'Restaurante', 'Oficina', 'Mercado'].map(grupoDe);
const POR_VEZ = 12;

export default function GuiaComercial({ bairro }: { bairro?: string }) {
  const {
    cidade, geo, comGoogle, empresas, carregando, selecionados, limpar, zonaSelecionada,
    localizacao, marcadorSelecionado,
  } = useGuia();
  const [busca, setBusca] = useState('');
  const [limite, setLimite] = useState(POR_VEZ);
  const [ordem, setOrdem] = useState<'destaques' | 'proximos'>('destaques');
  const palavras = normalizar(useDeferredValue(busca)).split(/\s+/).filter(Boolean);
  useEffect(() => setLimite(POR_VEZ), [selecionados, zonaSelecionada, ordem]);

  const areas = new Map(geo.features.map((f) => [f.properties.slug, f]));
  const doLugar = bairro ? empresas.filter((e) => e.bairro === bairro) : empresas;
  const naZona = zonaSelecionada ? doLugar.filter((e) => e.zona === zonaSelecionada) : doLugar;
  const achadas = naZona.filter((e) =>
    (!selecionados.size || selecionados.has(e.grupo)) && palavras.every((p) => e.busca.includes(p)));
  const ordenadas = [...achadas].sort((a, b) => {
    if (ordem === 'proximos' && localizacao) {
      const distancia = distanciaEmKm(localizacao, a) - distanciaEmKm(localizacao, b);
      if (distancia !== 0) return distancia;
    }
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
    return (a.featuredRank ?? Number.MAX_SAFE_INTEGER) - (b.featuredRank ?? Number.MAX_SAFE_INTEGER)
      || a.nome.localeCompare(b.nome, 'pt-BR');
  });
  const destaques = ordem === 'destaques' ? ordenadas.filter((e) => e.isFeatured) : [];
  const normais = ordem === 'destaques' ? ordenadas.filter((e) => !e.isFeatured) : ordenadas;
  const destaquesVisiveis = destaques.slice(0, limite);
  const normaisVisiveis = normais.slice(0, Math.max(0, limite - destaquesVisiveis.length));
  useEffect(() => {
    if (!marcadorSelecionado?.startsWith('empresa-')) return;
    const indice = achadas.findIndex((empresa) => `empresa-${empresa.id}` === marcadorSelecionado);
    if (indice >= limite) setLimite(indice + 1);
    const id = `cartao-${encodeURIComponent(marcadorSelecionado)}`;
    requestAnimationFrame(() => {
      const cartao = document.getElementById(id);
      if (!cartao) return;
      const caixa = cartao.getBoundingClientRect();
      if (caixa.top < 0 || caixa.bottom > window.innerHeight) {
        cartao.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
      }
    });
  }, [marcadorSelecionado, achadas, limite]);

  const contagem = new Map<string, number>();
  for (const e of naZona) contagem.set(e.grupo, (contagem.get(e.grupo) ?? 0) + 1);
  const contagemZonas = new Map<ZoneId, number>();
  for (const e of doLugar) {
    if (e.zona) contagemZonas.set(e.zona, (contagemZonas.get(e.zona) ?? 0) + 1);
  }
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

      <div className="guia-controles">
        <label className="guia-busca">Buscar
          <input type="search" value={busca} placeholder="Nome, tipo ou o que você precisa"
            aria-label="Buscar empresas" onChange={(e) => { setBusca(e.target.value); setLimite(POR_VEZ); }} />
        </label>
        <label className="guia-ordem">Ordenar por
          <select value={ordem} onChange={(evento) => setOrdem(evento.target.value as 'destaques' | 'proximos')}
            disabled={!localizacao} aria-label="Ordenar empresas">
            <option value="destaques">Destaques</option>
            <option value="proximos">Mais próximos de mim</option>
          </select>
        </label>
        <ControleLocalizacao />
      </div>
      <BotoesZona contagem={contagemZonas} totalGeral={doLugar.length} />
      <BotoesCategoria grupos={grupos} contagem={contagem} rotulo="Filtrar empresas por categoria" />

      <p className="guia-total" role="status">
        {carregando ? 'Procurando empresas…' : achadas.length === 1 ? '1 empresa' : `${achadas.length} empresas`}
      </p>
      {carregando && (
        <section className="guia-destaques" aria-label="Empresas em destaque">
          <header>
            <span className="secao-etiqueta">Setor de destaque</span>
            <h3>Carregando empresas…</h3>
          </header>
          <ul className="guia-grade guia-grade-destaques">
            {[1, 2, 3].map((n) => (
              <li key={`esqueleto-${n}`} className="cartao-empresa" aria-hidden="true">
                <div className="empresa-foto esqueleto" />
                <div className="empresa-corpo">
                  <div className="esqueleto linha titulo" /><div className="esqueleto linha" /><div className="esqueleto linha" />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!carregando && destaquesVisiveis.length > 0 && (
        <section className="guia-destaques" aria-label="Empresas em destaque">
          <header>
            <span className="secao-etiqueta">Setor de destaque</span>
            <h3>{zonaSelecionada ? `Destaques — ${configurarZona(zonaSelecionada).nome}` : 'Destaques da seleção'}</h3>
          </header>
          <ul className="guia-grade guia-grade-destaques">
            {destaquesVisiveis.map((e) => (
              <CartaoEmpresa key={e.id} empresa={e}
                bairroNome={areas.get(e.bairro)?.properties.nome ?? e.bairro} />
            ))}
          </ul>
        </section>
      )}
      {!carregando && normaisVisiveis.length > 0 && (
        <>
          {destaquesVisiveis.length > 0 && <h3 className="guia-outros-titulo">Outros estabelecimentos</h3>}
          <ul className="guia-grade" aria-busy={false}>
            {normaisVisiveis.map((e) => (
              <CartaoEmpresa key={e.id} empresa={e}
                bairroNome={areas.get(e.bairro)?.properties.nome ?? e.bairro} />
            ))}
          </ul>
        </>
      )}
      {!carregando && achadas.length === 0 && (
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
      {!carregando && destaquesVisiveis.length + normaisVisiveis.length < achadas.length && (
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
