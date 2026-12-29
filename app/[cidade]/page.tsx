import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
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
        <span className="hero-etiqueta">Guia local de {cidade.uf}</span>
        <h1>Descubra {cidade.nome}</h1>
        <p>Explore lugares, histórias e bairros com o mapa da cidade na palma da mão.</p>
        <div className="hero-acoes">
          <a className="botao-principal" href="#bairros">Explorar bairros</a>
          <a className="botao-secundario" href="#destaques">Ver pontos em destaque</a>
        </div>
      </header>

      <div className="estatisticas" aria-label="Resumo da cidade">
        <div><strong>{bairros.length}</strong><span>Bairros</span></div>
        <div><strong>{pontos.length}</strong><span>Pontos cadastrados</span></div>
        <div><strong>{zonas}</strong><span>Zonas</span></div>
      </div>

      <div className="secao-bairros" id="bairros">
        <div className="secao-cabecalho">
          <div>
            <span className="secao-etiqueta">Navegue pela cidade</span>
            <h2>Todos os bairros</h2>
          </div>
        </div>
        <ListaBairros bairros={bairros} cidade={cidade.slug} />
      </div>

      {pontosReais.length > 0 && (
        <div className="secao-destaques" id="destaques">
          <span className="secao-etiqueta">Explore mais</span>
          <h2>Pontos em destaque</h2>
          <div className="grade-destaques">
            {pontosReais.slice(0, 6).map((ponto) => (
              <Link
                key={ponto.id}
                className="cartao-destaque"
                href={`/${cidade.slug}/${ponto.bairro}#${ponto.id}`}
              >
                <span className="cartao-categoria">{ponto.categoria}</span>
                <h3>{ponto.nome}</h3>
                <p>{ponto.descricao}</p>
                <span className="cartao-link">Ver no bairro →</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
