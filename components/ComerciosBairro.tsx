import type { LocalComercial } from '@/lib/tipos';
import { ordenarDestaques } from '@/lib/destaques';

export default function ComerciosBairro({ locais, bairro }: {
  locais: LocalComercial[];
  bairro: string;
}) {
  const doBairro = ordenarDestaques(locais.filter((local) => local.bairro === bairro));
  if (!doBairro.length) return null;

  return (
    <section className="comercios-bairro" aria-labelledby="comercios-bairro-titulo">
      <span className="secao-etiqueta">Comércio local</span>
      <h2 id="comercios-bairro-titulo">Comércios do bairro</h2>
      <div className="grade-comercios">
        {doBairro.map((local) => (
          <article className={`comercio-bairro${local.destaque || local.isFeatured ? ' comercio-destaque' : ''}`}
            key={local.id}>
            {local.foto && <img src={local.foto} alt={`Fachada de ${local.nome}`} loading="lazy" />}
            <div className="comercio-bairro-corpo">
              { (local.destaque || local.isFeatured) && (
                <span className="selo-destaque">★ {local.featuredLabel || 'Comércio em destaque'}
                  {local.featuredRank ? ` #${local.featuredRank}` : ''}</span>
              )}
              <span className="cartao-categoria">{local.categoria}</span>
              <h3>{local.nome}</h3>
              {local.descricao && <p>{local.descricao}</p>}
              <address>{local.endereco}</address>
              <div className="comercio-bairro-acoes">
                {local.telefone && <a href={`tel:${local.telefone.replace(/[^\d+]/g, '')}`}>Telefone</a>}
                {local.whatsapp && <a href={`https://wa.me/55${local.whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
                {local.site && <a href={local.site} target="_blank" rel="noopener noreferrer">Site</a>}
                {local.instagram && <a href={local.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>}
              </div>
              {local.plano && local.plano !== 'basico' && <small>Plano {local.plano}</small>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
