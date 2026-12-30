import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AcoesCidade from '@/components/AcoesCidade';
import Destaques from '@/components/Destaques';
import ListaBairros from '@/components/ListaBairros';
import { lerPontos, listarBairros } from '@/lib/bairros';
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
  const [bairros, pontos] = await Promise.all([
    listarBairros(cidade.slug),
    lerPontos(cidade.slug),
  ]);
  const pontosReais = pontos.filter((ponto) => !ponto.exemplo);
  const zonas = new Set(bairros.map((bairro) => bairro.zona).filter(Boolean)).size;

  return (
    <section className="pagina-cidade surgir">
      <header className="hero-cidade">
        <h1>{cidade.nome}, <em>bairro por bairro</em></h1>
        <p>Praças, igrejas, praias e o comércio de perto. Abra um bairro no mapa para ver o que tem nele.</p>
        <AcoesCidade />
      </header>

      <div className="estatisticas" aria-label="Resumo da cidade">
        <div><strong>{bairros.length}</strong><span>bairros</span></div>
        <div><strong>{pontos.length}</strong><span>lugares mapeados</span></div>
        {zonas > 0 && <div><strong>{zonas}</strong><span>zonas</span></div>}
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
    </section>
  );
}
