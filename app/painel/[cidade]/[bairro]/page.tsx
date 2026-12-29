import type { Metadata } from 'next';
import { CIDADES } from '@/lib/cidades';
import { listarBairros } from '@/lib/bairros';

export const metadata: Metadata = { title: 'Editar bairro', robots: { index: false } };
export const dynamicParams = false;

interface Props {
  params: Promise<{ cidade: string; bairro: string }>;
  searchParams: Promise<{ estado?: string }>;
}

export async function generateStaticParams() {
  const porCidade = await Promise.all(CIDADES.map(async (cidade) =>
    (await listarBairros(cidade.slug)).map((bairro) => ({
      cidade: cidade.slug,
      bairro: bairro.slug,
    }))));
  return porCidade.flat();
}

export default async function Editar(props: Props) {
  if (process.env.GITHUB_PAGES === 'true') {
    return <main className="formulario"><h1>Painel indisponível</h1></main>;
  }
  const { default: EditorServidor } = await import('./EditorServidor');
  return <EditorServidor {...props} />;
}
