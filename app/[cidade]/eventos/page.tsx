import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { listarEventos } from '@/lib/comunidade';
import { buscarCidade, CIDADES } from '@/lib/cidades';

type Props = { params: Promise<{ cidade: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => CIDADES.map((cidade) => ({ cidade: cidade.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cidade = buscarCidade((await params).cidade);
  return cidade ? {
    title: `Eventos em ${cidade.nome}`,
    description: `Confira a agenda de eventos de ${cidade.nome}.`,
  } : {};
}

export default async function Eventos({ params }: Props) {
  const { cidade: slug } = await params;
  const cidade = buscarCidade(slug);
  if (!cidade) notFound();
  const eventos = await listarEventos(slug);

  return (
    <section className="pagina-listagem surgir">
      <header className="cabecalho-listagem">
        <span className="secao-etiqueta">Agenda</span>
        <h1>O que está marcado em {cidade.nome}</h1>
        <p>Feiras, shows e encontros com data confirmada.</p>
      </header>

      {!eventos.length && (
        <div className="estado-vazio">
          <strong>Nada marcado por enquanto</strong>
          <p>Novos eventos entram aqui depois de aprovados.</p>
        </div>
      )}

      <div className="grade-listagem">
        {eventos.map((evento) => (
          <article className="cartao-evento" key={evento.id}>
            <time dateTime={evento.inicio}>
              {new Date(evento.inicio).toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: 'short',
                timeZone: 'America/Fortaleza',
              })}
            </time>
            <div>
              {evento.oficial && <span className="selo oficial">✓ Oficial</span>}
              <span className="cartao-categoria">{evento.categoria}</span>
              <h2>{evento.nome}</h2>
              <p>{evento.descricao}</p>
              {evento.endereco && <address>{evento.endereco}</address>}
            </div>
          </article>
        ))}
      </div>

      <Link className="voltar" href={`/${slug}`}>← Voltar aos bairros</Link>
    </section>
  );
}
