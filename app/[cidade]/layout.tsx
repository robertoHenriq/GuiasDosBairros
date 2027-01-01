import Link from 'next/link';
import { notFound } from 'next/navigation';
import Busca from '@/components/Busca';
import ProvedorGuia from '@/components/guia/ContextoGuia';
import FiltroMapa from '@/components/guia/FiltroMapa';
import GuiaNaCidade from '@/components/guia/GuiaNaCidade';
import MapaBairros from '@/components/MapaBairros';
import { indiceDeBusca, lerGeometrias, lerPontos } from '@/lib/bairros';
import { buscarCidade } from '@/lib/cidades';
import { listarEventos } from '@/lib/comunidade';
import { lerParceiros } from '@/services/partnersService';
import { lerEstadosMapa } from '@/lib/mapa';

// relê o banco no máximo a cada 60 segundos
export const revalidate = 60;

export default async function LayoutCidade({ children, params }: {
  children: React.ReactNode; params: Promise<{ cidade: string }>;
}) {
  const cidade = buscarCidade((await params).cidade);
  if (!cidade) notFound();
  const [geo, pontos, itens, estados, parceiros, eventos] = await Promise.all([
    lerGeometrias(cidade.slug), lerPontos(cidade.slug), indiceDeBusca(cidade.slug), lerEstadosMapa(), lerParceiros(cidade.slug),
    listarEventos(cidade.slug),
  ]);

  return (
    <main style={{ '--cor-cidade': cidade.corPrincipal } as React.CSSProperties}>
      <ProvedorGuia cidade={cidade.slug} geo={geo} parceiros={parceiros} eventos={eventos}
        pontos={pontos.map(({ id, bairro, nome, lat, lon, categoria }) => ({ id, bairro, nome, lat, lon, categoria }))}>
        <header className="topo">
          <Link href={`/${cidade.slug}`} className="marca" aria-label={`Início de ${cidade.nome}`}>
            Guia dos Bairros
            <small>{cidade.nome}, {cidade.uf}</small>
          </Link>
          <nav className="navegacao-publica" aria-label="Navegação principal">
            <Link href={`/${cidade.slug}`}>Bairros</Link>
            <Link href={`/${cidade.slug}/locais`}>Locais</Link>
            <Link href={`/${cidade.slug}/eventos`}>Eventos</Link>
            <Link href={`/${cidade.slug}#empresas`}>Empresas</Link>
          </nav>
          <Busca itens={itens} />
        </header>
        <FiltroMapa />
        <div className="grade">
          <MapaBairros
            geo={geo}
            estados={estados}
            cidade={cidade.slug}
            cidadeNome={cidade.nome}
            cidadeCodigo={cidade.codigoIbge}
            cidadeUf={cidade.uf}
          />
          <aside>{children}</aside>
        </div>
        <GuiaNaCidade />
      </ProvedorGuia>
    </main>
  );
}
