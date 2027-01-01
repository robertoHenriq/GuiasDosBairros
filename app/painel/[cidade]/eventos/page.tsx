import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import ConfirmarExclusao from '@/components/ConfirmarExclusao';
import FormEvento from '@/components/FormEvento';
import { listarBairros } from '@/lib/bairros';
import { buscarCidade } from '@/lib/cidades';
import { explicarErroSupabase } from '@/lib/supabase/diagnostico';
import { exigirLogin } from '@/lib/supabase/editor';
import { excluirEvento, salvarEvento, type ValoresEvento } from '../../acoes';

export const metadata = { title: 'Gerenciar eventos', robots: { index: false } };

interface Props {
  params: Promise<{ cidade: string }>;
  searchParams: Promise<{ estado?: string }>;
}

function dataLocal(valor?: string | null) {
  if (!valor) return '';
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Fortaleza', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(valor));
  const parte = (tipo: Intl.DateTimeFormatPartTypes) => partes.find((item) => item.type === tipo)?.value ?? '';
  return `${parte('year')}-${parte('month')}-${parte('day')}T${parte('hour')}:${parte('minute')}`;
}

export default async function EventosPainel({ params, searchParams }: Props) {
  const { cidade } = await params;
  const { estado } = await searchParams;
  const configuracaoCidade = buscarCidade(cidade);
  if (!configuracaoCidade) notFound();
  const { supabase, pode } = await exigirLogin();
  if (!pode(cidade)) redirect('/painel');

  const [bairros, consulta, categorias] = await Promise.all([
    listarBairros(cidade),
    supabase.from('eventos')
      .select('id,bairro,nome,categoria,descricao,inicio,fim,endereco,lat,lon,status')
      .eq('cidade', cidade).order('inicio', { ascending: false }),
    supabase.from('categorias').select('id,nome').eq('cidade', cidade).eq('entidade', 'evento').order('nome'),
  ]);
  const opcoes = categorias.data ?? [];
  const inicial: ValoresEvento = {
    nome: '', bairro: bairros[0]?.slug ?? '', categoria: opcoes[0]?.nome ?? '',
    descricao: '', inicio: '', fim: '', endereco: '', coordenadas: '', status: 'pendente',
  };

  return (
    <main className="painel-admin">
      <Link className="voltar" href={`/painel/${cidade}`}>← Painel da cidade</Link>
      <header className="cabecalho-painel">
        <span className="secao-etiqueta">Agenda e programação</span>
        <h1>Eventos</h1>
        <p>Cadastre, revise e atualize eventos. Rascunhos e itens rejeitados não aparecem na agenda pública.</p>
      </header>
      <nav className="atalhos-painel" aria-label="Gestão da cidade">
        <Link href={`/painel/${cidade}`}>Bairros e zonas</Link>
        <Link href={`/painel/${cidade}/locais`}>Gerenciar locais</Link>
        <Link href={`/painel/${cidade}/categorias`}>Gerenciar categorias</Link>
        <Link href={`/painel/${cidade}/locais#ranking`}>Destaques e ranking</Link>
      </nav>
      {estado === 'excluido' && <p className="mensagem-painel sucesso" role="status">Evento excluído.</p>}
      {estado === 'erro' && <p className="mensagem-painel erro" role="alert">Não foi possível concluir a operação. Confira suas permissões e tente novamente.</p>}
      {(consulta.error || categorias.error) && (
        <p className="mensagem-painel erro" role="alert">
          {explicarErroSupabase(consulta.error ?? categorias.error!, 'carregar os eventos')}
          {' '}Execute a migração 008 para habilitar categorias em eventos.
        </p>
      )}
      <section className="editor-painel">
        <h2>Novo evento</h2>
        {!categorias.error && opcoes.length > 0 && (
          <FormEvento acao={salvarEvento.bind(null, cidade, null)} bairros={bairros}
            categorias={opcoes.map((categoria) => categoria.nome)} inicial={inicial} modo="criar" />
        )}
        {!categorias.error && !opcoes.length && (
          <p className="mensagem-painel aviso">Crie uma categoria de evento antes do cadastro.
            {' '}<Link href={`/painel/${cidade}/categorias`}>Criar categoria</Link>
          </p>
        )}
      </section>
      <section className="editor-painel">
        <h2>Eventos cadastrados <span className="contador-painel">{consulta.data?.length ?? '—'}</span></h2>
        {!consulta.error && !consulta.data?.length && <p>Nenhum evento cadastrado nesta cidade.</p>}
        {consulta.data?.map((evento) => {
          const valores: ValoresEvento = {
            nome: evento.nome, bairro: evento.bairro, categoria: evento.categoria,
            descricao: evento.descricao, inicio: dataLocal(evento.inicio), fim: dataLocal(evento.fim),
            endereco: evento.endereco ?? '',
            coordenadas: evento.lat != null && evento.lon != null ? `${evento.lat}, ${evento.lon}` : '',
            status: evento.status,
          };
          const bairroNome = bairros.find((bairro) => bairro.slug === evento.bairro)?.nome ?? evento.bairro;
          return (
            <details className="registro-painel" key={evento.id}>
              <summary>
                <span><strong>{evento.nome}</strong><small>{bairroNome} · {evento.categoria}</small></span>
                <span className={`status-painel ${evento.status}`}>{evento.status}</span>
              </summary>
              <FormEvento acao={salvarEvento.bind(null, cidade, evento.id)} bairros={bairros}
                categorias={opcoes.map((categoria) => categoria.nome)} inicial={valores} modo="editar" />
              <div className="form-excluir">
                <ConfirmarExclusao acao={excluirEvento.bind(null, cidade, evento.id)} item="evento" />
              </div>
            </details>
          );
        })}
      </section>
    </main>
  );
}
