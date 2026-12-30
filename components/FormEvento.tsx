'use client';

import { useActionState, useState } from 'react';
import type { EstadoEvento, ValoresEvento } from '@/app/painel/acoes';
import SeletorLocalizacao from './SeletorLocalizacao';

interface Props {
  acao: (anterior: EstadoEvento, form: FormData) => Promise<EstadoEvento>;
  bairros: { slug: string; nome: string }[];
  categorias: string[];
  inicial: ValoresEvento;
  modo: 'criar' | 'editar';
}

export default function FormEvento({ acao, bairros, categorias, inicial, modo }: Props) {
  const [estado, enviar, enviando] = useActionState(acao, {});
  const valores = estado.valores ?? inicial;
  const [coordenadas, setCoordenadas] = useState(inicial.coordenadas);
  const [mostrarMapa, setMostrarMapa] = useState(false);

  return (
    <form action={enviar} className="form-painel">
      {estado.erro && <p className="mensagem-painel erro" role="alert">{estado.erro}</p>}
      {estado.ok && <p className="mensagem-painel sucesso" role="status">Evento salvo com sucesso.</p>}
      <p className="ajuda-form">Cadastre os dados e escolha se o evento fica publicado ou como rascunho.</p>
      <div className="campos-painel">
        <label className="campo-largo">Nome do evento
          <input name="nome" required minLength={2} maxLength={120} defaultValue={valores.nome}
            placeholder="Ex.: Feira de artesanato do bairro" />
        </label>
        <label>Bairro
          <select name="bairro" required defaultValue={valores.bairro}>
            <option value="" disabled>Selecione o bairro</option>
            {bairros.map((bairro) => <option key={bairro.slug} value={bairro.slug}>{bairro.nome}</option>)}
          </select>
        </label>
        <label>Categoria
          <select name="categoria" required defaultValue={valores.categoria}>
            <option value="" disabled>Selecione a categoria</option>
            {categorias.map((categoria) => <option key={categoria} value={categoria}>{categoria}</option>)}
          </select>
        </label>
        <label>Começa em
          <input name="inicio" type="datetime-local" required defaultValue={valores.inicio} />
        </label>
        <label>Termina em <span className="texto-opcional">(opcional)</span>
          <input name="fim" type="datetime-local" defaultValue={valores.fim} />
        </label>
        <label className="campo-largo">Endereço <span className="texto-opcional">(opcional)</span>
          <input name="endereco" maxLength={200} defaultValue={valores.endereco}
            placeholder="Local onde o evento acontece" />
        </label>
        <label className="campo-largo">Descrição
          <textarea name="descricao" rows={4} maxLength={2000} defaultValue={valores.descricao}
            placeholder="O que o público precisa saber?" />
        </label>
      </div>
      <fieldset className="grupo-form">
        <legend>Marcar no mapa <span className="texto-opcional">(opcional)</span></legend>
        <label>Latitude, longitude
          <input name="coordenadas" placeholder="-7.11510, -34.82310" value={coordenadas}
            onChange={(evento) => setCoordenadas(evento.target.value)} />
        </label>
        <button type="button" className="botao-secundario painel-mapa"
          onClick={() => setMostrarMapa((mostrar) => !mostrar)}>
          {mostrarMapa ? 'Fechar mapa' : coordenadas ? 'Ajustar marcador no mapa' : 'Marcar no mapa'}
        </button>
        {mostrarMapa && <SeletorLocalizacao valor={coordenadas} aoAlterar={setCoordenadas} />}
      </fieldset>
      <label>Status da publicação
        <select name="status" required defaultValue={valores.status}>
          <option value="aprovado">Publicado</option>
          <option value="pendente">Rascunho / pendente</option>
          <option value="rejeitado">Não publicar</option>
        </select>
      </label>
      <button className="botao-principal" disabled={enviando}>
        {enviando ? 'Salvando…' : modo === 'criar' ? 'Cadastrar evento' : 'Salvar alterações'}
      </button>
    </form>
  );
}
