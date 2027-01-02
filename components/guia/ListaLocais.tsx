'use client';

import { useDeferredValue, useState, type CSSProperties } from 'react';
import { GRUPOS, grupoDe } from '@/lib/grupos';
import { normalizar } from '@/lib/texto';
import { ordenarDestaques } from '@/lib/destaques';
import { configurarZona, zonaDoBairro, type ZoneId } from '@/lib/zonesConfig';
import type { LocalComercial } from '@/lib/tipos';
import BotoesCategoria from './BotoesCategoria';
import BotoesZona from './BotoesZona';
import { useGuia } from './ContextoGuia';

export default function ListaLocais({ locais }: { locais: LocalComercial[] }) {
  const { geo, selecionados, zonaSelecionada } = useGuia();
  const [busca, setBusca] = useState('');
  const [limite, setLimite] = useState(5);
  const palavras = normalizar(useDeferredValue(busca)).split(/\s+/).filter(Boolean);
  const bairros = new Map(geo.features.map((feature) => [feature.properties.slug, feature.properties.nome]));
  const zonaDe = (local: LocalComercial) => zonaDoBairro(local.bairro, bairros.get(local.bairro));

  const contagemZonas = new Map<ZoneId, number>();
  for (const local of locais) {
    const zona = zonaDe(local);
    if (zona) contagemZonas.set(zona, (contagemZonas.get(zona) ?? 0) + 1);
  }
  const daZona = zonaSelecionada ? locais.filter((local) => zonaDe(local) === zonaSelecionada) : locais;
  const contagemCategorias = new Map<string, number>();
  for (const local of daZona) {
    const grupo = grupoDe(local.categoria);
    contagemCategorias.set(grupo, (contagemCategorias.get(grupo) ?? 0) + 1);
  }
  const grupos = GRUPOS.map((grupo) => grupo.id).filter((grupo) => contagemCategorias.has(grupo));
  const filtrados = ordenarDestaques(daZona.filter((local) => {
    const nomeBairro = bairros.get(local.bairro) ?? local.bairro;
    const texto = normalizar([local.nome, local.categoria, local.descricao, local.endereco, nomeBairro].join(' '));
    return (!selecionados.size || selecionados.has(grupoDe(local.categoria)))
      && palavras.every((palavra) => texto.includes(palavra));
  }));
  const destaques = filtrados.filter((local) => local.isFeatured);
  const normais = filtrados.filter((local) => !local.isFeatured);

  // Quando não há busca ativa, mostra apenas 5 empresas.
  // Quando o usuário pesquisa, mostra todos os resultados.
  const buscaAtiva = palavras.length > 0;
  const LIMITE_SEM_BUSCA = 5;
  const mostraTodos = buscaAtiva || filtrados.length <= LIMITE_SEM_BUSCA;
  const destaquesParaMostrar = mostraTodos ? destaques : destaques.slice(0, LIMITE_SEM_BUSCA);
  const normaisParaMostrar = mostraTodos ? normais : normais.slice(0, Math.max(0, LIMITE_SEM_BUSCA - destaquesParaMostrar.length));
  const temMaisParaMostrar = !mostraTodos && filtrados.length > (destaquesParaMostrar.length + normaisParaMostrar.length);

  function cartao(local: LocalComercial) {
    const zonaId = zonaDe(local);
    const zona = zonaId ? configurarZona(zonaId) : null;
    const rotulo = local.featuredLabel || 'Destaque';
    return (
      <article key={local.id} className={`cartao-local${local.isFeatured ? ' em-destaque' : ''}`}
        style={zona ? { '--zona-cor': zona.cor, '--zona-texto': zona.corTexto } as CSSProperties : undefined}>
        <div className="cartao-local-topo cartao-local-etiquetas">
          <span className="cartao-categoria">{local.categoria}</span>
          {zona && <span className="badge-zona">{zona.nome}</span>}
          {local.isFeatured && <span className="selo-destaque">
            ★ {rotulo}{local.featuredRank ? ` #${local.featuredRank}` : ''}
          </span>}
          {local.oficial && <span className="selo oficial">✓ Oficial</span>}
        </div>
        <h2>{local.nome}</h2>
        <p>{local.descricao}</p>
        <address>{local.endereco} · {bairros.get(local.bairro) ?? local.bairro}</address>
        {local.telefone && <p><a href={`tel:${local.telefone.replace(/[^\d+]/g, '')}`}>{local.telefone}</a></p>}
        {local.whatsapp && (
          <a href={`https://wa.me/55${local.whatsapp}`} target="_blank" rel="noopener noreferrer">
            Chamar no WhatsApp
          </a>
        )}
      </article>
    );
  }

  return (
    <>
      <div className="filtros-listagem">
        <label className="sr-only" htmlFor="busca-locais">Buscar estabelecimentos</label>
        <input id="busca-locais" type="search" value={busca}
          placeholder="Buscar por nome, categoria, bairro ou endereço"
          onChange={(evento) => setBusca(evento.target.value)} />
        <BotoesZona contagem={contagemZonas} totalGeral={locais.length} />
        <BotoesCategoria grupos={grupos} contagem={contagemCategorias} rotulo="Filtrar locais por categoria" />
      </div>
      <p className="guia-total" role="status">{filtrados.length} {filtrados.length === 1 ? 'local encontrado' : 'locais encontrados'}</p>
      {destaquesParaMostrar.length > 0 && (
        <section className="secao-destaques-listagem" aria-labelledby="destaques-locais">
          <header className="cabecalho-destaques">
            <span className="secao-etiqueta">Setor de destaque</span>
            <h2 id="destaques-locais">
              Destaques{zonaSelecionada ? ` — ${configurarZona(zonaSelecionada).nome}` : ''}
            </h2>
          </header>
          <div className="grade-listagem">{destaquesParaMostrar.map(cartao)}</div>
        </section>
      )}
      {normaisParaMostrar.length > 0 && (
        <>
          {destaquesParaMostrar.length > 0 && <h2 className="guia-outros-titulo">Outros estabelecimentos</h2>}
          <div className="grade-listagem">{normaisParaMostrar.map(cartao)}</div>
        </>
      )}
      {!buscaAtiva && filtrados.length > LIMITE_SEM_BUSCA && (
        <div className="estado-vazio">
          <p style={{ textAlign: 'center', marginTop: 16 }}>
            Mostrando os {destaquesParaMostrar.length + normaisParaMostrar.length} de {filtrados.length} resultados.
            <button type="button" onClick={() => setLimite(limite + LIMITE_SEM_BUSCA)}>Ver mais →</button>
          </p>
        </div>
      )}
      {!buscaAtiva && filtrados.length === 0 && (
        <div className="estado-vazio">
          <strong>{locais.length ? 'Nenhum local corresponde aos filtros' : 'Ainda não há locais publicados'}</strong>
          <p>{locais.length ? 'Tente outra zona, categoria ou busca.' : 'Quando um cadastro for aprovado, ele aparece aqui.'}</p>
        </div>
      )}
    </>
  );
}
