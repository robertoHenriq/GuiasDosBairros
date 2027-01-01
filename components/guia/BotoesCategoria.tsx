'use client';

import { buscarGrupo } from '@/lib/grupos';
import { useGuia } from './ContextoGuia';

export function IconeGrupo({ grupo }: { grupo: string }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.800"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={buscarGrupo(grupo).icone} /></svg>
  );
}

/** Botões de múltipla escolha; a seleção é a mesma em toda a página. */
export default function BotoesCategoria({ grupos, contagem, rotulo }: {
  grupos: string[]; contagem: ReadonlyMap<string, number>; rotulo: string;
}) {
  const { selecionados, alternar, limpar } = useGuia();
  return (
    <div className="chips" role="group" aria-label={rotulo}>
      <button type="button" aria-pressed={!selecionados.size} onClick={limpar}>Tudo</button>
      {grupos.map((g) => (
        <button key={g} type="button" aria-pressed={selecionados.has(g)} onClick={() => alternar(g)}>
          <IconeGrupo grupo={g} />{buscarGrupo(g).nome}
          {contagem.has(g) && <small>{contagem.get(g)}</small>}
        </button>
      ))}
    </div>
  );
}
