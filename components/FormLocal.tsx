'use client';

import { useActionState, useState } from 'react';
import type { EstadoLocal, ValoresLocal } from '@/app/painel/acoes';
import SeletorLocalizacao from './SeletorLocalizacao';

interface Props {
  acao: (anterior: EstadoLocal, form: FormData) => Promise<EstadoLocal>;
  bairros: { slug: string; nome: string }[];
  categorias: string[];
  inicial: ValoresLocal;
  modo: 'criar' | 'editar';
}

export default function FormLocal({ acao, bairros, categorias, inicial, modo }: Props) {
  const [estado, enviar, enviando] = useActionState(acao, {});
  const valores = estado.valores ?? inicial;
  const [coordenadas, setCoordenadas] = useState(inicial.coordenadas);
  const [mostrarMapa, setMostrarMapa] = useState(false);
  const [emDestaque, setEmDestaque] = useState(inicial.emDestaque === 'true');

  return (
    <form action={enviar} className="form-painel">
      {estado.erro && <p className="mensagem-painel erro" role="alert">{estado.erro}</p>}
      {estado.ok && <p className="mensagem-painel sucesso" role="status">Local salvo com sucesso.</p>}
      <p className="ajuda-form">Preencha os dados principais e marque o ponto no mapa. Você pode editar tudo depois.</p>
      <div className="campos-painel">
        <label className="campo-largo">Nome do local
          <input name="nome" required minLength={2} maxLength={120} defaultValue={valores.nome}
            placeholder="Ex.: Unidade de Saúde da Família" />
        </label>
        <label>O que você está cadastrando?
          <select name="tipo" required defaultValue={valores.tipo}>
            <option value="comercio">Estabelecimento</option>
            <option value="servico_publico">Serviço ou espaço público</option>
          </select>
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
        <label className="campo-largo">Endereço
          <input name="endereco" required minLength={5} maxLength={200} defaultValue={valores.endereco}
            placeholder="Rua, número e complemento" />
        </label>
      </div>

      <fieldset className="grupo-form">
        <legend>Localização</legend>
        <label>Latitude, longitude
          <input name="coordenadas" required placeholder="-7.11510, -34.82310" value={coordenadas}
            onChange={(evento) => setCoordenadas(evento.target.value)} />
        </label>
        <button type="button" className="botao-secundario painel-mapa"
          onClick={() => setMostrarMapa((mostrar) => !mostrar)}>
          {mostrarMapa ? 'Fechar mapa' : coordenadas ? 'Ajustar marcador no mapa' : 'Marcar no mapa'}
        </button>
        {mostrarMapa && <SeletorLocalizacao valor={coordenadas} aoAlterar={setCoordenadas} />}
        <small>Clique no local ou arraste o marcador. As coordenadas são preenchidas automaticamente.</small>
      </fieldset>

      <details className="opcoes-form">
        <summary>Contato e informações adicionais <span>opcional</span></summary>
        <div className="campos-painel">
          <label>Telefone<input name="telefone" type="tel" maxLength={30} defaultValue={valores.telefone} /></label>
          <label>WhatsApp (DDD e número)<input name="whatsapp" type="tel" inputMode="numeric"
            placeholder="83999998888" defaultValue={valores.whatsapp} /></label>
          <label>Horário<input name="horario" maxLength={500} placeholder="Seg a sex, 8h às 17h"
            defaultValue={valores.horario} /></label>
          <label>Site (URL HTTPS)<input name="site" type="url" placeholder="https://exemplo.com.br"
            defaultValue={valores.site} /></label>
          <label>Instagram (link do perfil)<input name="instagram" type="url"
            placeholder="https://instagram.com/perfil" defaultValue={valores.instagram} /></label>
          <label>Imagem (URL HTTPS)<input name="imagem" type="url"
            placeholder="https://exemplo.com/fachada.jpg" defaultValue={valores.imagem} /></label>
          <label className="campo-largo">Descrição<textarea name="descricao" rows={4} maxLength={2000}
            defaultValue={valores.descricao} placeholder="Informações úteis para quem vai visitar." /></label>
        </div>
      </details>

      <fieldset className="controle-destaque">
        <legend>Setor de destaque</legend>
        <label className="controle-destaque-ativo">
          <input type="checkbox" name="em_destaque" checked={emDestaque}
            onChange={(evento) => setEmDestaque(evento.target.checked)} />
          Exibir este local em destaque
        </label>
        {emDestaque && (
          <div className="campos-painel">
            <label>Posição no ranking (opcional)
              <input name="ordem_destaque" type="number" min={1} max={999}
                defaultValue={valores.posicaoDestaque} placeholder="Ex.: 1" />
            </label>
            <label>Texto do selo (opcional)
              <input name="rotulo_destaque" maxLength={40}
                defaultValue={valores.rotuloDestaque} placeholder="Destaque, Recomendado..." />
            </label>
          </div>
        )}
        <small className="texto-opcional">A posição menor aparece primeiro dentro dos filtros escolhidos.</small>
      </fieldset>

      <div className="campos-painel">
        <label>Plano comercial
          <select name="plano" defaultValue={valores.plano || 'basico'}>
            <option value="basico">Básico</option>
            <option value="destaque">Destaque</option>
            <option value="premium">Premium</option>
          </select>
        </label>
        <label className="controle-destaque-ativo">
          <input type="checkbox" name="ativo" defaultChecked={valores.ativo !== 'false'} />
          Comércio ativo no guia
        </label>
        <label>Status da publicação
          <select name="status" required defaultValue={valores.status}>
            <option value="aprovado">Publicado</option>
            <option value="pendente">Rascunho / pendente</option>
            <option value="rejeitado">Não publicar</option>
          </select>
        </label>
      </div>
      <button className="botao-principal" disabled={enviando}>
        {enviando ? 'Salvando…' : modo === 'criar' ? 'Cadastrar local' : 'Salvar alterações'}
      </button>
    </form>
  );
}
