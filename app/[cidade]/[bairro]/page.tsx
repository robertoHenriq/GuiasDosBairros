import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Filtravel, { AvisoFiltro } from '@/components/guia/Filtravel';
import { lerConteudo, lerPontos, listarBairros } from '@/lib/bairros';
import { buscarCidade, CIDADES } from '@/lib/cidades';
import { ordenarDestaques } from '@/lib/destaques';
import { configurarZona, zonaDoBairro } from '@/lib/zonesConfig';

type Props = { params: Promise<{ cidade: string; bairro: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
  const porCidade = await Promise.all(CIDADES.map(async (c) =>
    (await listarBairros(c.slug)).map((b) => ({ cidade: c.slug, bairro: b.slug }))));
  return porCidade.flat();
}

async function carregar(params: Props['params']) {
  const p = await params;
  const cidade = buscarCidade(p.cidade);
  if (!cidade) return null;
  const bairros = await listarBairros(cidade.slug);
  const bairro = bairros.find((b) => b.slug === p.bairro);
  return bairro ? { cidade, bairro } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await carregar(params);
  return d ? {
    title: `${d.bairro.nome}, ${d.cidade.nome}`,
    description: `Pontos turísticos, localização e informações do bairro ${d.bairro.nome}, em ${d.cidade.nome} (${d.cidade.uf}).`,
  } : {};
}

export default async function PaginaBairro({ params }: Props) {
  const d = await carregar(params);
  if (!d) notFound();
  const { cidade, bairro } = d;
  const [conteudo, todos] = await Promise.all([
    lerConteudo(cidade.slug, bairro.slug), lerPontos(cidade.slug),
  ]);
  const pontos = ordenarDestaques(todos.filter((p) => p.bairro === bairro.slug));
  const zonaId = zonaDoBairro(bairro.slug, bairro.nome);
  const zona = zonaId ? configurarZona(zonaId) : null;
  const rota = (destino: string) =>
    'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(destino);
  const foto = (arquivo: string) => `/fotos/${cidade.slug}/${arquivo}`;

  return (
    <article className="pagina-bairro surgir" key={bairro.slug}>
      <Link className="voltar" href={`/${cidade.slug}`}>← Todos os bairros</Link>

      <header className="cabecalho-bairro">
        {conteudo.bandeira && (
          <Image src={foto(conteudo.bandeira)} alt={`Bandeira de ${bairro.nome}`} width={96} height={64} />
        )}
        <div>
          {zona && <span className="badge-zona"
            style={{ '--zona-cor': zona.cor, '--zona-texto': zona.corTexto } as React.CSSProperties}>
            {zona.nome}
          </span>}
          {conteudo.zona && <span className="bairro-zona">{conteudo.zona}</span>}
          <h1>{bairro.nome}</h1>
        </div>
        {conteudo.oficial && <span className="selo oficial">✓ Conteúdo Oficial</span>}
      </header>

      <p className="descricao-bairro">
        {conteudo.descricao ?? 'Ainda não escrevemos sobre este bairro.'}
      </p>
      <a className="botao-como-chegar" href={rota(`${bairro.nome}, ${cidade.nome}, ${cidade.uf}`)} target="_blank" rel="noopener">
        Como chegar
      </a>

      {conteudo.historia && <><h2>História</h2><p className="longo">{conteudo.historia}</p></>}
      {conteudo.curiosidades && (
        <><h2>Curiosidades</h2><ul>{conteudo.curiosidades.map((c) => <li key={c}>{c}</li>)}</ul></>
      )}
      {conteudo.resumo && (
        <><h2>Resumo</h2>
          <dl>{conteudo.resumo.map((r) => <div key={r.rotulo}><dt>{r.rotulo}</dt><dd>{r.valor}</dd></div>)}</dl></>
      )}
      {conteudo.fotos && (
        <><h2>Fotos</h2>
          {conteudo.fotos.map((f) => (
            <figure key={f.arquivo}>
              <Image src={foto(f.arquivo)} alt={f.legenda} width={800} height={600}
                sizes="(min-width: 800px) 33vw, 100vw" />
              <figcaption>{f.legenda} · {f.credito}</figcaption>
            </figure>
          ))}</>
      )}

      <h2>Lugares para conhecer</h2>
      {!pontos.length && <p>Ainda não cadastramos lugares neste bairro.</p>}
      <AvisoFiltro categorias={pontos.map((p) => p.categoria)} zonas={pontos.map(() => zonaId)} />
      {pontos.map((p) => (
        <Filtravel como="section" categoria={p.categoria} zonaBairro={zonaId}
          key={p.id} id={p.id} className={`ponto${p.isFeatured ? ' ponto-em-destaque' : ''}`}
          style={p.isFeatured && zona ? { '--zona-cor': zona.cor, '--zona-texto': zona.corTexto } as React.CSSProperties : undefined}>
          <h3>{p.nome} {p.exemplo && <span className="selo">Exemplo</span>}
            {p.isFeatured && <span className="selo-destaque">
              ★ {p.featuredLabel || 'Destaque'}{p.featuredRank ? ` #${p.featuredRank}` : ''}
            </span>}
            {p.oficial && <span className="selo oficial">✓ Oficial</span>}</h3>
          <small>{p.categoria}{p.horario && ` · ${p.horario}`}</small>
          <p>{p.descricao}</p>
          {p.fonte && (
            <p className="fonte-ponto">
              Fonte: <a href={p.fonte} target="_blank" rel="noopener noreferrer">OpenStreetMap</a>
              {' · ODbL 1.0'}
            </p>
          )}
          {!p.exemplo && <a href={rota(`${p.lat},${p.lon}`)} target="_blank" rel="noopener">Traçar rota</a>}
        </Filtravel>
      ))}
    </article>
  );
}
