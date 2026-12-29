import Link from 'next/link';
import { notFound } from 'next/navigation';
import Busca from '@/components/Busca';
import MapaBairros from '@/components/MapaBairros';
import { indiceDeBusca, lerGeometrias, lerPontos } from '@/lib/bairros';
import { buscarCidade } from '@/lib/cidades';

// relê o banco no máximo a cada 60 segundos
export const revalidate = 60;

export default async function LayoutCidade({ children, params }: {
  children: React.ReactNode; params: Promise<{ cidade: string }>;
}) {
  const cidade = buscarCidade((await params).cidade);
  if (!cidade) notFound();
  const [geo, pontos, itens] = await Promise.all([
    lerGeometrias(cidade.slug), lerPontos(cidade.slug), indiceDeBusca(cidade.slug),
  ]);

  return (
    <main style={{ '--principal': cidade.corPrincipal } as React.CSSProperties}>
      <header className="topo">
        <Link href={`/${cidade.slug}`} className="marca" aria-label={`Início de ${cidade.nome}`}>
          <span className="marca-marca" aria-hidden="true">GB</span>
          <span><small>Guia dos</small>Bairros</span>
        </Link>
        <nav className="navegacao-publica" aria-label="Navegação principal">
          <Link href={`/${cidade.slug}`}>Bairros</Link>
          <Link href={`/${cidade.slug}/locais`}>Locais</Link>
          <Link href={`/${cidade.slug}/eventos`}>Eventos</Link>
        </nav>
        <Busca itens={itens} />
      </header>
      <div className="grade">
        <MapaBairros geo={geo} cidade={cidade.slug} pontos={pontos} />
        <aside>{children}</aside>
      </div>
    </main>
  );
}
