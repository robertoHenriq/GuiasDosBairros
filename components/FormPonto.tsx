'use client';

import { useActionState, useState } from 'react';
import type { EstadoPonto, ValoresPonto } from '@/app/painel/acoes';
import { CATEGORIAS } from '@/lib/categorias';
import SeletorLocalizacao from './SeletorLocalizacao';

interface Props {
  acao: (anterior: EstadoPonto, form: FormData) => Promise<EstadoPonto>;
  botao: string;
  inicial?: ValoresPonto;
}

export default function FormPonto({ acao, botao, inicial }: Props) {
  const [estado, enviar, enviando] = useActionState(acao, {});
  const v = estado.valores ?? (estado.ok ? undefined : inicial);
  const [coordenadas, setCoordenadas] = useState(v?.coordenadas ?? '');
  const [mostrarMapa, setMostrarMapa] = useState(false);

  return (
    // a key recria os campos com o que voltou do servidor
    <form action={enviar} key={JSON.stringify(v ?? null)}>
      {estado.erro && <p role="alert">{estado.erro}</p>}
      {estado.ok && <p role="status">Ponto salvo.</p>}
      <label>Nome<input name="nome" required minLength={2} maxLength={120} defaultValue={v?.nome} /></label>
      <label>Categoria
        <select name="categoria" required defaultValue={v?.categoria ?? ''}>
          <option value="" disabled>Escolha…</option>
          {CATEGORIAS.map((c) => <option key={c}>{c}</option>)}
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
      <button disabled={enviando}>{enviando ? 'Salvando…' : botao}</button>
    </form>
  );
}
