import type { EmpresaCartao } from '@/lib/empresas';
import { IconeImagem, IconeInstagram, IconeRota, IconeSite } from './Icones';
import MiniMapaBairro from './MiniMapaBairro';

export default function CartaoEmpresa({ empresa: e }: { empresa: EmpresaCartao }) {
  const maps = `https://www.google.com/maps/search/?api=1&query=${e.lat},${e.lon}`;
  const externo = { target: '_blank', rel: 'noopener noreferrer' };

  return (
    <li className={e.isFeatured ? 'cartao-empresa destaque' : 'cartao-empresa'}>
      <div className="empresa-foto">
        {e.imagem
          // <img> simples: as fotos vêm de endereços externos variados
          ? <img src={e.imagem} alt={`Fachada de ${e.nome}`} width={640} height={400} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
          : <span className="empresa-sem-foto"><IconeImagem /> Sem foto</span>}
        {e.isFeatured && <span className="empresa-selo">★ Destaque</span>}
      </div>

      <div className="empresa-corpo">
        <div className="empresa-etiquetas">
          <span className="cartao-categoria">{e.categoria}</span>
          {e.exemplo && <span className="selo">Exemplo</span>}
        </div>
        <h3>{e.nome}</h3>
        <p>{e.endereco}</p>

        <a className="empresa-mapa acao" href={maps} {...externo} aria-label={`Ver ${e.nome} no Google Maps`}>
          {e.mapa && <MiniMapaBairro mapa={e.mapa} />}
          <span>{e.bairroNome}</span>
        </a>

        <div className="empresa-acoes">
          <a className="acao principal" href={maps} {...externo}><IconeRota /> Como chegar</a>
          {e.site && <a className="acao" href={e.site} {...externo} aria-label={`Site de ${e.nome}`}><IconeSite /> Site</a>}
          {e.instagram && <a className="acao" href={e.instagram} {...externo} aria-label={`Instagram de ${e.nome}`}><IconeInstagram /> Instagram</a>}
        </div>
      </div>
    </li>
  );
}
