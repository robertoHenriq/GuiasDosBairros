/** Guia comercial em página própria, SEM mapa: é onde os dados do Google podem aparecer. */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ProvedorGuia from '@/components/guia/ContextoGuia';
import GuiaComercial from '@/components/guia/GuiaComercial';
import { lerGeometrias } from '@/lib/bairros';
import { buscarCidade, CIDADES } from '@/lib/cidades';
import { lerParceiros } from '@/services/partnersService';

export const revalidate = 60;
export const dynamicParams = false;
export const generateStaticParams = () => CIDADES.map((c) => ({ cidade: c.slug }));
export const metadata: Metadata = { title: 'Empresas locais' };

export default async function Empresas({ params }: { params: Promise<{ cidade: string }> }) {
  const cidade = buscarCidade((await params).cidade);
  if (!cidade) notFound();
  const [geo, parceiros] = await Promise.all([lerGeometrias(cidade.slug), lerParceiros(cidade.slug)]);
  return (
    <main style={{ '--cor-cidade': cidade.corPrincipal } as React.CSSProperties}>
      <Link className="voltar" href={`/${cidade.slug}`}>← Guia de {cidade.nome}</Link>
      <ProvedorGuia cidade={cidade.slug} geo={geo} parceiros={parceiros}
        comGoogle={process.env.NEXT_PUBLIC_GOOGLE_PLACES === '1'}>
        <GuiaComercial />
      </ProvedorGuia>
    </main>
  );
}
