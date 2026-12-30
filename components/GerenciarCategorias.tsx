'use client';

import { useActionState } from 'react';
import type { CategoriaEntidade, EstadoCategoria } from '@/app/painel/acoes';

interface Categoria { id: number; nome: string; }
type AcaoCategoria = (
  entidade: CategoriaEntidade, nomeAtual: string | null,
  anterior: EstadoCategoria, form: FormData,
) => Promise<EstadoCategoria>;
type AcaoFormulario = (anterior: EstadoCategoria, form: FormData) => Promise<EstadoCategoria>;
interface Props {
  entidades: { tipo: CategoriaEntidade; titulo: string; descricao: string; categorias: Categoria[] }[];
  acao: AcaoCategoria;
}

function FormNovaCategoria({ acao, entidade }: {
  acao: AcaoFormulario; entidade: CategoriaEntidade;
}) {
  const [estado, enviar, enviando] = useActionState(acao, {});
  return (
    <form action={enviar} className="form-categoria-nova">
      <label>Nova categoria
        <input name="nome" required maxLength={40} placeholder="Ex.: Unidade de saúde" />
      </label>
      {estado.erro && <p className="mensagem-painel erro" role="alert">{estado.erro}</p>}
      {estado.ok && <p className="mensagem-painel sucesso" role="status">Categoria criada.</p>}
      <button className="botao-principal" disabled={enviando}>
        {enviando ? 'Criando…' : `Criar categoria ${entidade === 'local' ? 'de local' : entidade === 'ponto' ? 'de ponto' : 'de evento'}`}
      </button>
    </form>
  );
}

function FormEditarCategoria({ acao, categoria }: { acao: AcaoFormulario; categoria: Categoria }) {
  const [estado, enviar, enviando] = useActionState(acao, {});
  return (
    <form action={enviar} className="form-categoria-editar">
      <label className="sr-only" htmlFor={`categoria-${categoria.id}`}>Nome da categoria {categoria.nome}</label>
      <input id={`categoria-${categoria.id}`} name="nome" required maxLength={40} defaultValue={categoria.nome} />
      {estado.erro && <p className="mensagem-painel erro" role="alert">{estado.erro}</p>}
      {estado.ok && <p className="mensagem-painel sucesso" role="status">Nome atualizado.</p>}
      <button disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar nome'}</button>
    </form>
  );
}

export default function GerenciarCategorias({ entidades, acao }: Props) {
  return (
    <div className="categorias-painel">
      {entidades.map((entidade) => (
        <section className="bloco-categoria" key={entidade.tipo}>
          <header>
            <h2>{entidade.titulo}</h2>
            <p>{entidade.descricao}</p>
          </header>
          {entidade.categorias.length ? (
            <ul className="lista-categorias">
              {entidade.categorias.map((categoria) => (
                <li key={categoria.id}>
                  <FormEditarCategoria
                    categoria={categoria}
                    acao={acao.bind(null, entidade.tipo, categoria.nome)}
                  />
                </li>
              ))}
            </ul>
          ) : <p>Nenhuma categoria ainda.</p>}
          <FormNovaCategoria acao={acao.bind(null, entidade.tipo, null)} entidade={entidade.tipo} />
        </section>
      ))}
      <p className="ajuda-form">Ao renomear uma categoria, os locais, pontos ou eventos já cadastrados são atualizados junto.</p>
    </div>
  );
}
