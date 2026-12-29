import Link from 'next/link';
import { notFound } from 'next/navigation';
import Busca from '@/components/Busca';
import GuiaComercial from '@/components/guia/GuiaComercial';
import MapaBairros from '@/components/MapaBairros';
import { indiceDeBusca, lerGeometrias, lerPontos } from '@/lib/bairros';
import { buscarCidade } from '@/lib/cidades';
import { lerParceiros } from '@/services/partnersService';
import { lerEstadosMapa } from '@/lib/mapa';

// relê o banco no máximo a cada 60 segundos
export const revalidate = 60;

export default async function LayoutCidade({ children, params }: {
  children: React.ReactNode; params: Promise<{ cidade: string }>;
}) {
  const cidade = buscarCidade((await params).cidade);
  if (!cidade) notFound();
  const [geo, pontos, itens, estados, parceiros] = await Promise.all([
    lerGeometrias(cidade.slug), lerPontos(cidade.slug), indiceDeBusca(cidade.slug), lerEstadosMapa(), lerParceiros(cidade.slug),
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
          <Link href={`/${cidade.slug}#empresas`}>Empresas</Link>
        </nav>
        <Busca itens={itens} />
      </header>
      <div className="grade">
        <MapaBairros
          geo={geo}
          estados={estados}
          cidade={cidade.slug}
          cidadeNome={cidade.nome}
          cidadeCodigo={cidade.codigoIbge}
          cidadeUf={cidade.uf}
          pontos={pontos.map(({ bairro, nome, lat, lon }) => ({ bairro, nome, lat, lon }))}
        />
        <aside>{children}</aside>
      </div>
      <GuiaComercial cidade={cidade.slug} geo={geo} parceiros={parceiros} />
    </main>
  );
}
