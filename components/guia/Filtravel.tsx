'use client';

import { grupoDe } from '@/lib/grupos';
import type { ZoneId } from '@/lib/zonesConfig';
import { useGuia } from './ContextoGuia';

/** Esconde o bloco quando a categoria dele não foi escolhida (o HTML continua completo para o Google). */
export default function Filtravel({ categoria, como: Bloco = 'div', ...resto }:
  { categoria: string; zonaBairro?: ZoneId | null; como?: 'div' | 'section' | 'article' }
  & React.HTMLAttributes<HTMLElement>) {
  const { selecionados, zonaSelecionada } = useGuia();
  const { zonaBairro, ...atributos } = resto;
  return <Bloco {...atributos}
    hidden={(selecionados.size > 0 && !selecionados.has(grupoDe(categoria)))
      || Boolean(zonaSelecionada && zonaBairro !== zonaSelecionada)} />;
}

export function AvisoFiltro({ categorias, zonas }: { categorias: string[]; zonas?: (ZoneId | null)[] }) {
  const { selecionados, limpar, zonaSelecionada, selecionarZona } = useGuia();
  const ocultos = categorias.filter((categoria, indice) =>
    (selecionados.size > 0 && !selecionados.has(grupoDe(categoria)))
      || Boolean(zonaSelecionada && zonas?.[indice] !== zonaSelecionada)).length;
  if (!ocultos) return null;
  return (
    <p className="aviso-filtro">
      {ocultos === 1 ? '1 item escondido' : `${ocultos} itens escondidos`} pelos filtros.{' '}
      <button type="button" onClick={() => { limpar(); selecionarZona(null); }}>Mostrar tudo</button>
    </p>
  );
}
