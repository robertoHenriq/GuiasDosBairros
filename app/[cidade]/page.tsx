import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AcoesCidade from '@/components/AcoesCidade';
import Destaques from '@/components/Destaques';
import ListaBairros from '@/components/ListaBairros';
import { lerPontos, listarBairros } from '@/lib/bairros';
import { buscarCidade, CIDADES } from '@/lib/cidades';
import { listarLocais } from '@/lib/comunidade';

type Props = { params: Promise<{ cidade: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => CIDADES.map((c) => ({ cidade: c.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cidade = buscarCidade((await params).cidade);
  const url = `${(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://guiadosbairros.com').replace(/\/$/, '')}/${cidade?.slug ?? ''}`;
  return cidade ? {
    title: `Bairros de João Pessoa: mapa, lugares e comércios`,
    description: `Explore os bairros de João Pessoa com mapa, praias, praças, igrejas, pontos turísticos e comércios locais. Informações para moradores e visitantes.`,
    alternates: { canonical: url },
    openGraph: {
      type: 'website', locale: 'pt_BR', url,
      title: 'Guia dos Bairros de João Pessoa',
      description: 'Praias, bairros, lugares e comércios em João Pessoa.',
    },
    twitter: {
      card: 'summary_large_image',
      title: 'Guia dos Bairros de João Pessoa',
      description: 'Mapa, pontos turísticos e comércios da capital paraibana.',
    },
  } : {};
}

export default async function PaginaCidade({ params }: Props) {
  const cidade = buscarCidade((await params).cidade);
  if (!cidade) notFound();
  const [bairros, pontos, locais] = await Promise.all([
    listarBairros(cidade.slug),
    lerPontos(cidade.slug),
    listarLocais(cidade.slug),
  ]);
  const pontosReais = pontos.filter((ponto) => !ponto.exemplo);
  const locaisEmDestaque = locais.filter((l) => l.isFeatured || l.destaque).slice(0, 5);

  return (
    <section className="pagina-cidade surgir">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'City',
        name: cidade.nome,
        containedInPlace: { '@type': 'AdministrativeArea', name: 'Paraíba' },
        description: 'Guia local de bairros, praias, atrações, comércios e serviços de João Pessoa.',
        url: `${(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://guiadosbairros.com').replace(/\/$/, '')}/${cidade.slug}`,
      }) }} />
      <header className="hero-cidade">
        <h1>{cidade.nome}, <em>bairro por bairro</em></h1>
        <p>Praças, igrejas, praias e o comércio de perto. Abra um bairro no mapa para ver o que tem nele.</p>
        <AcoesCidade />
      </header>

      <div className="estatisticas" aria-label="Resumo da cidade">
        <div><strong>{bairros.length}</strong><span>bairros</span></div>
        <div><strong>{pontos.length}</strong><span>lugares mapeados</span></div>
      </div>

      <div className="secao-bairros" id="bairros">
        <div className="secao-cabecalho">
          <div>
            <span className="secao-etiqueta">Índice</span>
            <h2>Onde você está?</h2>
          </div>
        </div>
        <ListaBairros bairros={bairros} cidade={cidade.slug} />
      </div>

      {pontosReais.length > 0 && (
        <div className="secao-destaques" id="destaques">
          <span className="secao-etiqueta">Para sair de casa</span>
          <h2>Vale a visita</h2>
          <Destaques cidade={cidade.slug}
            pontos={pontosReais.map(({ id, bairro, nome, categoria, descricao, isFeatured, featuredRank, featuredLabel }) =>
              ({ id, bairro, nome, categoria, descricao, isFeatured, featuredRank, featuredLabel }))} />
        </div>
      )}

      {locaisEmDestaque.length > 0 && (
        <div className="secao-destaques" id="empresas">
          <span className="secao-etiqueta">Comércio local</span>
          <h2>Comércios em destaque</h2>
          <div className="grade-listagem">
            {locaisEmDestaque.map((local) => (
              <article key={local.id} className={`cartao-local${local.isFeatured ? ' em-destaque' : ''}`}>
                <div className="cartao-local-topo cartao-local-etiquetas">
                  <span className="cartao-categoria">{local.categoria}</span>
                  {local.isFeatured && <span className="selo-destaque">★ Destaque</span>}
                </div>
                <h3>{local.nome}</h3>
                <p>{local.descricao}</p>
                <address>{local.endereco} · {local.bairro}</address>
                {local.whatsapp && (
                  <a href={`https://wa.me/55${local.whatsapp}`} target="_blank" rel="noopener noreferrer">
                    WhatsApp
                  </a>
                )}
              </article>
            ))}
          </div>
          <p style={{ textAlign: 'center', marginTop: 12px }}>
            <a href={`/${cidade.slug}/locais`} style={{ color: 'var(--principal)', fontWeight: '700' }}>
              Ver todos os comércios →
            </a>
          </p>
        </div>
      )}
    </section>
  );
}
