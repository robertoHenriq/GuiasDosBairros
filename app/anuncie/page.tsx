import type { Metadata } from 'next';
import Link from 'next/link';
import FormAnuncie from '@/components/FormAnuncie';

export const metadata: Metadata = {
  title: 'Anuncie no Guia dos Bairros',
  description: 'Planos de destaque para comércios em João Pessoa. Apareça no mapa e seja encontrado por moradores e visitantes.',
  alternates: { canonical: 'https://guiadosbairros.com/anuncie' },
  openGraph: {
    type: 'website',
    title: 'Anuncie no Guia dos Bairros de João Pessoa',
    description: 'Destaque seu comércio com planos Básico, Destaque e Premium.',
  },
};

const PLANOS = [
  { nome: 'Básico', preco: 'R$ 49/mês', destaque: false,
    beneficios: ['Cadastro no guia', 'Categoria e endereço', 'Link de contato', 'Atualização mensal'] },
  { nome: 'Destaque', preco: 'R$ 149/mês', destaque: true,
    beneficios: ['Tudo do Básico', 'Topo da categoria', 'Selo de destaque', 'Pin destacado no mapa'] },
  { nome: 'Premium', preco: 'R$ 299/mês', destaque: false,
    beneficios: ['Tudo do Destaque', 'Posição prioritária', 'Galeria de fotos', 'Relatório mensal de interesse'] },
];

export default function Anuncie() {
  return (
    <main className="pagina-anuncie">
      <section className="anuncie-hero">
        <span className="secao-etiqueta">Anuncie em João Pessoa</span>
        <h1>Seu comércio encontrado por quem está perto</h1>
        <p>Coloque sua empresa no mapa, nos bairros e nas buscas de moradores, turistas e visitantes.</p>
      </section>
      <section className="planos-anuncie" aria-label="Planos de anúncio">
        {PLANOS.map((plano) => (
          <article className={plano.destaque ? 'plano destacado' : 'plano'} key={plano.nome}>
            {plano.destaque && <span className="plano-selo">Mais escolhido</span>}
            <h2>{plano.nome}</h2>
            <strong className="plano-preco">{plano.preco}</strong>
            <ul>{plano.beneficios.map((beneficio) => <li key={beneficio}>✓ {beneficio}</li>)}</ul>
            <Link href="#contato" className="botao-principal">Quero este plano</Link>
          </article>
        ))}
      </section>
      <section id="contato" className="contato-anuncie">
        <div>
          <span className="secao-etiqueta">Fale com o comercial</span>
          <h2>Vamos destacar seu negócio</h2>
          <p>Conte o bairro e o objetivo do seu estabelecimento. Em seguida, continuamos pelo WhatsApp.</p>
        </div>
        <FormAnuncie />
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: 'Anúncios locais no Guia dos Bairros',
        areaServed: { '@type': 'City', name: 'João Pessoa' },
        provider: { '@type': 'Organization', name: 'Guia dos Bairros', url: 'https://guiadosbairros.com' },
      }) }} />
    </main>
  );
}
