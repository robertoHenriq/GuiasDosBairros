'use client';

import { useEffect, useId, useRef, useState } from 'react';

export default function ConfirmarExclusao({ acao, item, aviso }: {
  acao: (dados: FormData) => void | Promise<void>;
  item: string;
  aviso?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  const tituloId = useId();

  useEffect(() => {
    if (aberto) dialogo.current?.showModal();
    else if (dialogo.current?.open) dialogo.current.close();
  }, [aberto]);

  return (
    <>
      <button type="button" className="botao-perigo" onClick={() => setAberto(true)}>
        Excluir {item}
      </button>
      <dialog ref={dialogo} className="modal-confirmacao" aria-labelledby={tituloId}
        onCancel={() => setAberto(false)} onClose={() => setAberto(false)}>
        <h2 id={tituloId}>Excluir {item}?</h2>
        <p>Esta ação não pode ser desfeita.</p>
        {aviso && <p className="mensagem-painel aviso">{aviso}</p>}
        <div className="acoes-modal-confirmacao">
          <button type="button" onClick={() => setAberto(false)}>Manter cadastro</button>
          <form action={acao}>
            <button className="botao-perigo">Confirmar exclusão</button>
          </form>
        </div>
      </dialog>
    </>
  );
}
