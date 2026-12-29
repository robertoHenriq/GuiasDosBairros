'use client';

import { grupoDe } from '@/lib/grupos';
import { useGuia } from './ContextoGuia';

/** Esconde o bloco quando a categoria dele não foi escolhida (o HTML continua completo para o Google). */
export default function Filtravel({ categoria, como: Bloco = 'div', ...resto }:
  { categoria: string; como?: 'div' | 'section' | 'article' } & React.HTMLAttributes<HTMLElement>) {
  const { selecionados } = useGuia();
  return <Bloco {...resto} hidden={selecionados.size > 0 && !selecionados.has(grupoDe(categoria))} />;
}

export function AvisoFiltro({ categorias }: { categorias: string[] }) {
  const { selecionados, limpar } = useGuia();
  const ocultos = selecionados.size ? categorias.filter((c) => !selecionados.has(grupoDe(c))).length : 0;
  if (!ocultos) return null;
  return (
    <p className="aviso-filtro">
      {ocultos === 1 ? '1 item escondido' : `${ocultos} itens escondidos`} pelo filtro.{' '}
      <button type="button" onClick={limpar}>Mostrar tudo</button>
    </p>
  );
}
