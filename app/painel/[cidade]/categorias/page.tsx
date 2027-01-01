import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import GerenciarCategorias from '@/components/GerenciarCategorias';
import { buscarCidade } from '@/lib/cidades';
import { exigirLogin } from '@/lib/supabase/editor';
import { excluirCategoria, gerenciarCategoria, type CategoriaEntidade } from '../../acoes';

export const metadata = { title: 'Categorias do guia', robots: { index: false } };

interface Props { params: Promise<{ cidade: string }> }

const TIPOS: { tipo: CategoriaEntidade; titulo: string; descricao: string }[] = [
  { tipo: 'local', titulo: 'Estabelecimentos e serviços públicos', descricao: 'Categorias compartilhadas por comércios e locais públicos.' },
  { tipo: 'ponto', titulo: 'Pontos turísticos e culturais', descricao: 'Praias, praças, museus e outros pontos dos bairros.' },
  { tipo: 'evento', titulo: 'Eventos', descricao: 'Tipos de evento para organizar a agenda da cidade.' },
];

export default async function CategoriasPage({ params }: Props) {
  const { cidade } = await params;
  const configuracaoCidade = buscarCidade(cidade);
  if (!configuracaoCidade) notFound();
  const { supabase, pode } = await exigirLogin();
  if (!pode(cidade)) redirect('/painel');
  const consulta = await supabase.from('categorias')
    .select('id,entidade,nome').eq('cidade', cidade).order('nome');
  const entidades = TIPOS.map((tipo) => ({
    ...tipo,
    categorias: (consulta.data ?? []).filter((categoria) => categoria.entidade === tipo.tipo),
  }));

  return (
    <main className="painel-admin">
      <Link className="voltar" href="/painel">← Painel</Link>
      <header className="cabecalho-painel">
        <span className="secao-etiqueta">Organização do conteúdo</span>
        <h1>Categorias de {configuracaoCidade.nome}</h1>
        <p>Crie opções reutilizáveis nos formulários e renomeie categorias existentes sem editar cada registro.</p>
      </header>
      <nav className="atalhos-painel" aria-label="Gestão da cidade">
        <Link href={`/painel/${cidade}`}>Bairros e zonas</Link>
        <Link href={`/painel/${cidade}/locais`}>Estabelecimentos e locais</Link>
        <Link href={`/painel/${cidade}/eventos`}>Eventos</Link>
        <Link href={`/painel/${cidade}/locais#ranking`}>Destaques e ranking</Link>
      </nav>
      {consulta.error && (
        <p className="mensagem-painel erro" role="alert">
          Não foi possível carregar as categorias. Execute a migração
          {' '}<code>supabase/migrations/008_painel_eventos_categorias.sql</code> no Supabase.
        </p>
      )}
      {!consulta.error && <GerenciarCategorias
        entidades={entidades}
        acao={gerenciarCategoria.bind(null, cidade)}
        acaoExcluir={excluirCategoria.bind(null, cidade)}
      />}
    </main>
  );
}
