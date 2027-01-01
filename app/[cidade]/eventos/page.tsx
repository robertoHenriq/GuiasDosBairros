import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import EventosCidade from '@/components/guia/EventosCidade';
import { buscarCidade, CIDADES } from '@/lib/cidades';

type Props = { params: Promise<{ cidade: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => CIDADES.map((cidade) => ({ cidade: cidade.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cidade = buscarCidade((await params).cidade);
  return cidade ? {
    title: `Eventos em ${cidade.nome}`,
    description: `Confira a agenda de eventos de ${cidade.nome}.`,
  } : {};
}

export default async function Eventos({ params }: Props) {
  const { cidade: slug } = await params;
  const cidade = buscarCidade(slug);
  if (!cidade) notFound();
  return (
    <section className="pagina-listagem surgir">
      <header className="cabecalho-listagem">
        <span className="secao-etiqueta">Agenda</span>
        <h1>O que está marcado em {cidade.nome}</h1>
        <p>Feiras, shows e encontros com data confirmada.</p>
      </header>

      <EventosCidade />

      <Link className="voltar" href={`/${slug}`}>← Voltar aos bairros</Link>
    </section>
  );
}
