'use client';

import { useGuia } from './ContextoGuia';

export default function ControleLocalizacao() {
  const { localizacao, localizacaoAtiva, erroLocalizacao, obterLocalizacao, pararLocalizacao } = useGuia();

  return (
    <div className="controle-localizacao">
      <button type="button" className={localizacao ? 'botao-localizacao ativo' : 'botao-localizacao'}
        onClick={localizacaoAtiva ? pararLocalizacao : obterLocalizacao}
        aria-pressed={localizacaoAtiva}>
        {localizacaoAtiva ? 'Parar compartilhamento' : localizacao ? 'Perto de mim · ativo' : 'Usar minha localização'}
      </button>
      {localizacaoAtiva && !localizacao && <span role="status">Aguardando localização…</span>}
      {erroLocalizacao && <span className="aviso-localizacao" role="status">{erroLocalizacao}</span>}
    </div>
  );
}
