'use client';

import { useActionState, useState, useEffect } from 'react';
import type { EstadoPonto, ValoresPonto } from '@/app/painel/acoes';
import SeletorLocalizacao from './SeletorLocalizacao';

interface Props {
  acao: (anterior: EstadoPonto, form: FormData) => Promise<EstadoPonto>;
  botao: string;
  inicial?: ValoresPonto;
  categorias: string[];
}

export default function FormPonto({ acao, botao, inicial, categorias }: Props) {
  const [estado, enviar, enviando] = useActionState(acao, {});
  const v = estado.valores ?? (estado.ok ? undefined : inicial);
  const [coordenadas, setCoordenadas] = useState(v?.coordenadas ?? '');
  const [mostrarMapa, setMostrarMapa] = useState(false);
  const [emDestaque, setEmDestaque] = useState(v?.emDestaque === 'true');

  // Sincroniza coordenadas quando o ponto de edição muda
  useEffect(() => {
    setCoordenadas(v?.coordenadas ?? '');
  }, [v?.coordenadas]);

  return (
    // a key recria os campos com o que voltou do servidor
    <form action={enviar} key={JSON.stringify(v ?? null)}>
      {estado.erro && <p role="alert">{estado.erro}</p>}
      {estado.aviso && <p className="mensagem-painel aviso" role="status">{estado.aviso}</p>}
      {estado.ok && <p role="status">Ponto salvo.</p>}
      <label>Nome<input name="nome" required minLength={2} maxLength={120} defaultValue={v?.nome} /></label>
      <label>Categoria
        <select name="categoria" required defaultValue={v?.categoria ?? ''}>
          <option value="" disabled>Escolha…</option>
          {categorias.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label>Coordenadas (no Google Maps, clique com o botão direito no local e copie os números)
        <input
          name="coordenadas"
          required
          placeholder="-7.11510, -34.82310"
          value={coordenadas}
          onChange={(evento) => setCoordenadas(evento.target.value)}
        />
      </label>
      <button type="button" onClick={() => setMostrarMapa((mostrar) => !mostrar)}>
        {mostrarMapa ? 'Fechar mapa' : 'Escolher no mapa'}
      </button>
      {mostrarMapa && <SeletorLocalizacao valor={coordenadas} aoAlterar={setCoordenadas} />}
      <label>Palavras-chave, separadas por vírgula<input name="tags" defaultValue={v?.tags} /></label>
      <label>Horário de funcionamento<input name="horario" maxLength={200} defaultValue={v?.horario} /></label>
      <label>Descrição<textarea name="descricao" rows={3} maxLength={2000} defaultValue={v?.descricao} /></label>
      <fieldset className="controle-destaque">
        <legend>Setor de destaque</legend>
        <label className="controle-destaque-ativo">
          <input type="checkbox" name="em_destaque" checked={emDestaque}
            onChange={(evento) => setEmDestaque(evento.target.checked)} />
          Exibir este ponto em destaque
        </label>
        {emDestaque && (
          <div className="campos-painel">
            <label>Posição no ranking (opcional)
              <input name="ordem_destaque" type="number" min={1} max={999}
                defaultValue={v?.posicaoDestaque} placeholder="Ex.: 1" />
            </label>
            <label>Texto do selo (opcional)
              <input name="rotulo_destaque" maxLength={40}
                defaultValue={v?.rotuloDestaque} placeholder="Destaque, Recomendado..." />
            </label>
          </div>
        )}
      </fieldset>
      <button disabled={enviando}>{enviando ? 'Salvando…' : botao}</button>
    </form>
  );
}
