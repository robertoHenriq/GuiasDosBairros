import type { Metadata } from 'next';
import Link from 'next/link';
import CenaAmanhecer from '@/components/inicio/CenaAmanhecer';
import Revelar from '@/components/inicio/Revelar';
import { CIDADE_PADRAO } from '@/lib/cidades';
import './inicio.css';

export const metadata: Metadata = {
  title: 'João Pessoa, bairro por bairro',
  description: 'O primeiro lugar do Brasil a ver o sol nascer. Conheça João Pessoa antes de explorar o guia.',
};

const MOMENTOS = [
  {
    titulo: 'O sol nasce aqui primeiro',
    texto: 'João Pessoa fica no ponto mais oriental das Américas, a Ponta do Seixas. É, no litoral '
      + 'brasileiro, onde o dia começa mais cedo.',
    icone: 'M12 2v3M12 19v3M4.200 4.200l2.100 2.100M17.700 17.700l2.100 2.100M2 12h3M19 12h3M4.200 19.800l2.100-2.100M17.700 6.300l2.100-2.100M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z',
  },
  {
    titulo: '24 km de praias urbanas',
    texto: 'Tambaú, Cabo Branco, Manaíra e Bessa formam uma orla contínua, com calçadão, barracas '
      + 'e coqueiros do início ao fim.',
    icone: 'M3 17q3-4 6 0t6 0t6 0M3 12q3-4 6 0t6 0t6 0M4 21h16',
  },
  {
    titulo: 'A terceira cidade mais antiga do Brasil',
    texto: 'Fundada em 1585, guarda no Centro Histórico igrejas, casarões e ladeiras de quatro '
      + 'séculos, hoje Patrimônio Histórico Nacional.',
    icone: 'M4 9l8-5 8 5zM6 12v6M10 12v6M14 12v6M18 12v6M4 21h16',
  },
  {
    titulo: 'Cidade Criativa da Unesco',
    texto: 'Em 2017, a Unesco deu a João Pessoa o título de Cidade Criativa do Artesanato, '
      + 'reconhecendo o trabalho de rendeiras e artesãos locais.',
    icone: 'M12 2l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 16l-5.600 3 1.200-6.200L3 9.500l6.300-.8z',
  },
];

export default function Inicio() {
  return (
    <div className="pagina-inicial">
      <header className="herói-inicial">
        <CenaAmanhecer />
        <div className="herói-conteudo">
          <span className="herói-selo">Guia dos Bairros · edição de lançamento</span>
          <h1>João Pessoa</h1>
          <p>A capital mais verde do Nordeste. Praia, história de quatro séculos e o bairro onde você mora,
            tudo num mapa só.</p>
          <Link className="botao-vamos-conferir" href={`/${CIDADE_PADRAO.slug}`}>
            Vamos conferir
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.200"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </Link>
        </div>
        <svg className="herói-onda" viewBox="0 0 1200 80" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 40q150 40 300 0t300 0t300 0t300 0V80H0Z" fill="var(--fundo)" />
        </svg>
      </header>

      <main className="corpo-inicial">
        <Revelar como="section" className="secao-momentos" aria-label="Sobre João Pessoa">
          <ul className="grade-momentos">
            {MOMENTOS.map((m, i) => (
              <Revelar como="li" key={m.titulo} atraso={i * 90}>
                <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.700"
                  strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={m.icone} /></svg>
                <h2>{m.titulo}</h2>
                <p>{m.texto}</p>
              </Revelar>
            ))}
          </ul>
        </Revelar>

        <Revelar como="section" className="secao-retrato">
          <figure>
            <img
              src="https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/Montagem_Jo%C3%A3o_Pessoa.jpg/1200px-Montagem_Jo%C3%A3o_Pessoa.jpg"
              alt="Mosaico de fotos de João Pessoa: orla, Centro Histórico e o Farol do Cabo Branco"
              loading="lazy"
            />
            <figcaption>Fotos: colaboradores do Wikimedia Commons, licença Creative Commons.</figcaption>
          </figure>
          <div className="retrato-texto">
            <span className="secao-etiqueta">Por que vir</span>
            <h2>Uma cidade do tamanho de um bairro</h2>
            <p>Dá para tomar um café na orla de manhã, almoçar no Centro Histórico e ver o pôr do sol
              na falésia do Cabo Branco, tudo no mesmo dia. É esse tamanho que o Guia dos Bairros
              ajuda você a aproveitar: rua a rua, praça a praça.</p>
            <Link className="botao-secundario" href={`/${CIDADE_PADRAO.slug}`}>Abrir o mapa da cidade →</Link>
          </div>
        </Revelar>
      </main>
    </div>
  );
}
