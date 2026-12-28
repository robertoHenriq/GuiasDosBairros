import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ListaBairros from '@/components/ListaBairros';
import { listarBairros } from '@/lib/bairros';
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
  const bairros = await listarBairros(cidade.slug);

  return (
    <div className="surgir">
      <h1>Bairros de {cidade.nome}</h1>
      <p>{bairros.length} bairros. Toque no mapa ou escolha na lista.</p>
      <ListaBairros bairros={bairros} cidade={cidade.slug} />
    </div>
  );
}
