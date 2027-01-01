'use client';

import { useCallback, useState } from 'react';
import type { NormalizedCompany } from '@/lib/tipos';
import { imagensDaEmpresa } from '@/services/mergeService';

/** Tenta as imagens em ordem; se uma quebrar, passa para a próxima. */
export default function FotoEmpresa({ empresa: e }: { empresa: NormalizedCompany }) {
  const opcoes = imagensDaEmpresa(e);
  const [falhas, setFalhas] = useState(0);
  const atual = opcoes[Math.min(falhas, opcoes.length - 1)];
  const ilustrativa = falhas >= opcoes.length - 1;
  const proxima = useCallback(() => setFalhas((n) => Math.min(n + 1, opcoes.length - 1)), [opcoes.length]);

  // Se não há nenhuma imagem disponível, mostra placeholder
  if (opcoes.length === 0) {
    return (
      <div className="empresa-foto">
        <span className="empresa-credito">Sem imagem</span>
      </div>
    );
  }

  return (
    <>
      <img
        key={atual}
        src={atual}
        alt={ilustrativa ? '' : `Fachada de ${e.nome}`}
        width={640}
        height={400}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={ilustrativa ? undefined : proxima}
        ref={(img) => {
          if (!ilustrativa && img?.complete && !img.naturalWidth) proxima();
        }}
      />
      {ilustrativa ? (
        <span className="empresa-credito">Imagem ilustrativa</span>
      ) : (
        atual === e.fotoApi && e.creditoFoto && (
          e.creditoFoto.url
            ? <a className="empresa-credito acao" href={e.creditoFoto.url} target="_blank" rel="noopener noreferrer">Foto: {e.creditoFoto.texto}</a>
            : <span className="empresa-credito">Foto: {e.creditoFoto.texto}</span>
        )
      )}
    </>
  );
}
