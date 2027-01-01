'use client';

import { useActionState, useEffect, useState } from 'react';
import type { EstadoRankingDestaque } from '@/app/painel/acoes';

interface Props {
  acao: (anterior: EstadoRankingDestaque, form: FormData) => Promise<EstadoRankingDestaque>;
  posicao: number | null;
}

export default function EditarRankingRapido({ acao, posicao }: Props) {
  const [estado, enviar, enviando] = useActionState(acao, {});
  const [valor, setValor] = useState(posicao?.toString() ?? '');
  useEffect(() => {
    if (estado.ok) setValor(estado.posicao?.toString() ?? '');
  }, [estado]);

  return (
    <form action={enviar} className="form-ranking-rapido">
      <label>Posição
        <input type="number" name="ordem_destaque" min={1} max={999}
          value={valor} onChange={(evento) => setValor(evento.target.value)} aria-label="Posição do destaque" />
      </label>
      <button disabled={enviando}>{enviando ? 'Salvando…' : 'Atualizar ordem'}</button>
      {estado.erro && <p className="mensagem-painel erro" role="alert">{estado.erro}</p>}
      {estado.ok && <p className="mensagem-painel sucesso" role="status">Ordem atualizada.</p>}
    </form>
  );
}
