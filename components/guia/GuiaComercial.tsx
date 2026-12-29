'use client';

import { useSelectedLayoutSegment } from 'next/navigation';
import { useDeferredValue, useState } from 'react';
import type { EmpresaCartao } from '@/lib/empresas';
import { normalizar } from '@/lib/texto';
import CartaoEmpresa from './CartaoEmpresa';
import './guia.css';

const PLURAL: Record<string, string> = {
  Farmácia: 'Farmácias', Restaurante: 'Restaurantes', Oficina: 'Oficinas', Mercado: 'Supermercados',
  Padaria: 'Padarias', Hotel: 'Hotéis', Loja: 'Lojas', Serviços: 'Serviços', Outro: 'Outros',
};
const FIXAS = ['Farmácia', 'Restaurante', 'Oficina', 'Mercado'];
const POR_VEZ = 12;

/** Aparece na capa (todas as empresas) e nas páginas de bairro (só as do bairro). */
export default function GuiaComercial({ empresas, demonstracao }: { empresas: EmpresaCartao[]; demonstracao: boolean }) {
  const segmento = useSelectedLayoutSegment();
  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState('');
  const [limite, setLimite] = useState(POR_VEZ);
  const palavras = normalizar(useDeferredValue(busca)).split(/\s+/).filter(Boolean);

  if (segmento === 'locais' || segmento === 'eventos') return null;

  const doLugar = segmento ? empresas.filter((e) => e.bairro === segmento) : empresas;
  const achadas = doLugar.filter((e) =>
    (!categoria || e.categoria === categoria) && palavras.every((p) => e.busca.includes(p)));
  const categorias = [...new Set([...FIXAS, ...doLugar.map((e) => e.categoria)])];

  return (
    <section id="empresas" className="guia" aria-labelledby="guia-titulo">
      <header>
        <span className="secao-etiqueta">Guia comercial</span>
        <h2 id="guia-titulo">{segmento ? 'Empresas neste bairro' : 'Empresas locais'}</h2>
        {demonstracao && (
          <p className="guia-aviso">Demonstração: as empresas abaixo são fictícias e somem quando houver cadastros aprovados.</p>
        )}
      </header>

      <input type="search" value={busca} placeholder="Buscar por nome, categoria ou palavra-chave"
        aria-label="Buscar empresas" onChange={(e) => { setBusca(e.target.value); setLimite(POR_VEZ); }} />
      <div className="guia-chips" role="group" aria-label="Filtrar por categoria">
        {['', ...categorias].map((c) => (
          <button key={c} type="button" aria-pressed={c === categoria}
            onClick={() => { setCategoria(c); setLimite(POR_VEZ); }}>
            {c ? PLURAL[c] ?? c : 'Todos'}
          </button>
        ))}
      </div>

      <p className="guia-total" role="status">
        {achadas.length === 1 ? '1 empresa' : `${achadas.length} empresas`}
      </p>
      {achadas.length ? (
        <ul className="guia-grade">
          {achadas.slice(0, limite).map((e) => <CartaoEmpresa key={e.id} empresa={e} />)}
        </ul>
      ) : (
        <div className="estado-vazio">
          <strong>Nenhuma empresa encontrada</strong>
          <p>Tente outra palavra ou categoria.</p>
        </div>
      )}
      {achadas.length > limite && (
        <button type="button" className="guia-mais" onClick={() => setLimite(limite + POR_VEZ)}>Mostrar mais</button>
      )}
    </section>
  );
}
