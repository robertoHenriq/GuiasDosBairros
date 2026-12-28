import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ListaBairros from '@/components/ListaBairros';
import MapaBairros from '@/components/MapaBairros';
import { lerConteudo, lerGeometrias, listarBairros } from '@/lib/bairros';
import { buscarCidade, CIDADES } from '@/lib/cidades';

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
  return bairro ? { cidade, bairros, bairro } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await carregar(params);
  return d ? {
    title: `${d.bairro.nome}, ${d.cidade.nome}`,
    description: `Localização e informações do bairro ${d.bairro.nome}, em ${d.cidade.nome} (${d.cidade.uf}).`,
  } : {};
}

export default async function PaginaBairro({ params }: Props) {
  const d = await carregar(params);
  if (!d) notFound();
  const { cidade, bairros, bairro } = d;
  const [geo, conteudo] = await Promise.all([
    lerGeometrias(cidade.slug), lerConteudo(cidade.slug, bairro.slug),
  ]);
  const mapas = 'https://www.google.com/maps/search/?api=1&query='
    + encodeURIComponent(`${bairro.nome}, ${cidade.nome}, ${cidade.uf}`);

  return (
    <main style={{ '--principal': cidade.corPrincipal } as React.CSSProperties}>
      <header>
        <Link href={`/${cidade.slug}`}>← {cidade.nome}</Link>
        <h1>{bairro.nome}</h1>
      </header>
      <div className="grade">
        <MapaBairros geo={geo} cidade={cidade.slug} selecionado={bairro.slug} />
        <aside>
          <p>{conteudo.descricao ?? 'A história deste bairro ainda está sendo preparada.'}</p>
          {conteudo.curiosidades && <ul>{conteudo.curiosidades.map((c) => <li key={c}>{c}</li>)}</ul>}
          <p><a href={mapas} target="_blank" rel="noopener">Como chegar ↗</a></p>
          <ListaBairros bairros={bairros} cidade={cidade.slug} atual={bairro.slug} />
        </aside>
      </div>
    </main>
  );
}
