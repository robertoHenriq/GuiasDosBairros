import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ListaBairros from '@/components/ListaBairros';
import MapaBairros from '@/components/MapaBairros';
import { listarBairros, lerGeometrias } from '@/lib/bairros';
import { buscarCidade, CIDADES } from '@/lib/cidades';

type Props = { params: Promise<{ cidade: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => CIDADES.map((c) => ({ cidade: c.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cidade = buscarCidade((await params).cidade);
  return cidade ? {
    title: `Bairros de ${cidade.nome}`,
    description: `Mapa interativo dos bairros de ${cidade.nome} (${cidade.uf}).`,
  } : {};
}

export default async function PaginaCidade({ params }: Props) {
  const cidade = buscarCidade((await params).cidade);
  if (!cidade) notFound();
  const [geo, bairros] = await Promise.all([lerGeometrias(cidade.slug), listarBairros(cidade.slug)]);

  return (
    <main style={{ '--principal': cidade.corPrincipal } as React.CSSProperties}>
      <header>
        <h1>Bairros de {cidade.nome}</h1>
        <p>{bairros.length} bairros. Toque no mapa ou busque pelo nome.</p>
      </header>
      <div className="grade">
        <MapaBairros geo={geo} cidade={cidade.slug} />
        <aside><ListaBairros bairros={bairros} cidade={cidade.slug} /></aside>
      </div>
    </main>
  );
}
