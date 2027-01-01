'use client';

import Link from 'next/link';
import type { LocalComercial } from '@/lib/tipos';
import { configurarZona, zonaDoBairro, type ZoneId } from '@/lib/zonesConfig';
import type { CSSProperties } from 'react';

export default function CartaoEmpresa({
  empresa,
  bairroNome,
}: {
  empresa: LocalComercial;
  bairroNome: string;
}) {
  const zonaId = zonaDoBairro(empresa.bairro, bairroNome);
  const zona = zonaId ? configurarZona(zonaId) : null;
  const maps = `https://www.google.com/maps/search/?api=1&query=${empresa.lat},${empresa.lon}`;
  const externo = { target: '_blank', rel: 'noopener noreferrer' };

  return (
    <li
      id={`cartao-empresa-${empresa.id}`}
      className={`cartao-empresa${empresa.isFeatured ? ' comercio-destaque' : ''}`}
      style={zona ? { '--zona-cor': zona.cor, '--zona-texto': zona.corTexto } as CSSProperties : undefined}
    >
      {empresa.foto && (
        <img
          src={empresa.foto}
          alt={`Fachada de ${empresa.nome}`}
          loading="lazy"
          width={320}
          height={200}
        />
      )}
      <div className="comercio-bairro-corpo">
        {(empresa.destaque || empresa.isFeatured) && (
          <span className="selo-destaque">
            ★ {empresa.featuredLabel || 'Comércio em destaque'}
            {empresa.featuredRank ? ` #${empresa.featuredRank}` : ''}
          </span>
        )}
        <span className="cartao-categoria">{empresa.categoria}</span>
        <h3>{empresa.nome}</h3>
        {empresa.descricao && <p>{empresa.descricao}</p>}
        <address>{empresa.endereco}</address>
        <div className="comercio-bairro-acoes">
          {empresa.telefone && (
            <a href={`tel:${empresa.telefone.replace(/[^\d+]/g, '')}`}>Telefone</a>
          )}
          {empresa.whatsapp && (
            <a href={`https://wa.me/55${empresa.whatsapp}`} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
          )}
          {empresa.site && (
            <a href={empresa.site} target="_blank" rel="noopener noreferrer">Site</a>
          )}
          {empresa.instagram && (
            <a href={empresa.instagram} target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
          )}
        </div>
        {empresa.plano && empresa.plano !== 'basico' && (
          <small>Plano {empresa.plano}</small>
        )}
      </div>
    </li>
  );
}
