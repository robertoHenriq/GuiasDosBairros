import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CIDADE_PADRAO } from '@/lib/cidades';

export default function Inicio() {
  if (process.env.GITHUB_PAGES === 'true') {
    return (
      <main>
        <h1>Guia dos Bairros</h1>
        <p><Link href={`/${CIDADE_PADRAO.slug}`}>Abrir o guia de {CIDADE_PADRAO.nome}</Link></p>
      </main>
    );
  }
  redirect(`/${CIDADE_PADRAO.slug}`);
}
