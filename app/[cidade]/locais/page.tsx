import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ListaLocais from '@/components/guia/ListaLocais';
import { listarLocais } from '@/lib/comunidade';
import { buscarCidade, CIDADES } from '@/lib/cidades';

type Props = { params: Promise<{ cidade: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => CIDADES.map((cidade) => ({ cidade: cidade.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cidade = buscarCidade((await params).cidade);
  return cidade ? {
    title: `Comércio e serviços em ${cidade.nome}`,
    description: `Encontre estabelecimentos e serviços públicos em ${cidade.nome}.`,
  } : {};
}

export default async function Locais({ params }: Props) {
  const { cidade: slug } = await params;
  const cidade = buscarCidade(slug);
  if (!cidade) notFound();
  const locais = await listarLocais(slug);

  return (
    <section className="pagina-listagem surgir">
      <header className="cabecalho-listagem">
        <span className="secao-etiqueta">Cadastros aprovados</span>
        <h1>Onde resolver as coisas</h1>
        <p>Comércio e serviços de {cidade.nome}, com endereço e, quando houver, WhatsApp.</p>
      </header>

      <ListaLocais locais={locais} />

      <Link className="voltar" href={`/${slug}`}>← Voltar aos bairros</Link>
    </section>
  );
}
