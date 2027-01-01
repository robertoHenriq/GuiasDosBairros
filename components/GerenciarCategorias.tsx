'use client';

import { useActionState } from 'react';
import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { CategoriaEntidade, EstadoCategoria } from '@/app/painel/acoes';

interface Categoria { id: number; nome: string; }
type AcaoCategoria = (
  entidade: CategoriaEntidade, nomeAtual: string | null,
  anterior: EstadoCategoria, form: FormData,
) => Promise<EstadoCategoria>;
type AcaoFormulario = (anterior: EstadoCategoria, form: FormData) => Promise<EstadoCategoria>;
type AcaoExcluir = (entidade: CategoriaEntidade, nome: string) => Promise<EstadoCategoria>;
interface Props {
  entidades: { tipo: CategoriaEntidade; titulo: string; descricao: string; categorias: Categoria[] }[];
  acao: AcaoCategoria;
  acaoExcluir: AcaoExcluir;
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

function ExcluirCategoria({ categoria, entidade, acao }: {
  categoria: Categoria; entidade: CategoriaEntidade; acao: AcaoExcluir;
}) {
  const [aberto, setAberto] = useState(false);
  const [estado, setEstado] = useState<EstadoCategoria>({});
  const [enviando, iniciarTransicao] = useTransition();
  const dialogo = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (aberto) dialogo.current?.showModal();
    else if (dialogo.current?.open) dialogo.current.close();
  }, [aberto]);

  const excluir = () => iniciarTransicao(async () => {
    const resultado = await acao(entidade, categoria.nome);
    setEstado(resultado);
    if (resultado.ok) {
      setAberto(false);
      router.refresh();
    }
  });

  return (
    <>
      <button type="button" className="botao-perigo botao-excluir-categoria"
        aria-label={`Excluir categoria ${categoria.nome}`} onClick={() => { setEstado({}); setAberto(true); }}>
        Excluir
      </button>
      <dialog ref={dialogo} className="modal-confirmacao" aria-labelledby={`excluir-categoria-${categoria.id}`}
        onCancel={() => setAberto(false)} onClose={() => setAberto(false)}>
        <h2 id={`excluir-categoria-${categoria.id}`}>Excluir categoria?</h2>
        <p>Tem certeza que deseja excluir <strong>{categoria.nome}</strong>?</p>
        <p className="mensagem-painel aviso">Os registros vinculados serão mantidos e passarão para a categoria “Outro”.</p>
        {estado.erro && <p className="mensagem-painel erro" role="alert">{estado.erro}</p>}
        <div className="acoes-modal-confirmacao">
          <button type="button" disabled={enviando} onClick={() => setAberto(false)}>Cancelar</button>
          <button type="button" className="botao-perigo" disabled={enviando} onClick={excluir}>
            {enviando ? 'Excluindo…' : 'Confirmar exclusão'}
          </button>
        </div>
      </dialog>
    </>
  );
}

export default function GerenciarCategorias({ entidades, acao, acaoExcluir }: Props) {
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
                  {categoria.nome.trim().toLocaleLowerCase('pt-BR') === 'outro'
                    ? <span className="categoria-reservada">Categoria padrão</span>
                    : <ExcluirCategoria categoria={categoria} entidade={entidade.tipo} acao={acaoExcluir} />}
                </li>
              ))}
            </ul>
          ) : <p>Nenhuma categoria ainda.</p>}
          <FormNovaCategoria acao={acao.bind(null, entidade.tipo, null)} entidade={entidade.tipo} />
        </section>
      ))}
      <p className="ajuda-form">Ao renomear uma categoria, os registros vinculados são atualizados. Ao excluir, eles são preservados e movidos para “Outro”.</p>
    </div>
  );
}
