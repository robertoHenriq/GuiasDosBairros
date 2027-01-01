import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import EditarRankingRapido from '@/components/EditarRankingRapido';
import ConfirmarExclusao from '@/components/ConfirmarExclusao';
import FormLocal from '@/components/FormLocal';
import { listarBairros } from '@/lib/bairros';
import { buscarCidade } from '@/lib/cidades';
import { explicarErroSupabase } from '@/lib/supabase/diagnostico';
import { exigirLogin } from '@/lib/supabase/editor';
import { excluirLocal, salvarLocal, salvarOrdemDestaque, type ValoresLocal } from '../../acoes';

export const metadata = { title: 'Gerenciar locais', robots: { index: false } };

interface Props {
  params: Promise<{ cidade: string }>;
  searchParams: Promise<{ dias?: string; qtd?: string; busca?: string; estado?: string }>;
}

/** Quanto tempo e quantos cadastros a lista de recentes mostra. */
const PERIODOS = [7, 30, 90];
const QUANTIDADES = [5, 10, 20];
const COLUNAS = 'id,bairro,tipo,nome,categoria,descricao,endereco,telefone,whatsapp,lat,lon,abre,fecha,aberto_24h,horario_texto,site,instagram,imagem,status,em_destaque,ordem_destaque,rotulo_destaque,atualizado_em';
const UM_DIA = 86_400_000;

export default async function LocaisPainel({ params, searchParams }: Props) {
  const { cidade } = await params;
  const configuracaoCidade = buscarCidade(cidade);
  if (!configuracaoCidade) notFound();
  const { supabase, pode } = await exigirLogin();
  if (!pode(cidade)) redirect('/painel');
  const filtro = await searchParams;
  const dias = PERIODOS.includes(Number(filtro.dias)) ? Number(filtro.dias) : 30;
  const quantidade = QUANTIDADES.includes(Number(filtro.qtd)) ? Number(filtro.qtd) : 10;
  const busca = (filtro.busca ?? '').trim().slice(0, 120);
  const locais = () => supabase.from('locais').select(COLUNAS).eq('cidade', cidade);
  // sem busca: só o que mudou no período; com busca: qualquer cadastro pelo nome
  const lista = busca
    ? locais().ilike('nome', `%${busca.replace(/[\\%_]/g, '\\$&')}%`).order('nome').limit(quantidade)
    : locais().gte('atualizado_em', new Date(Date.now() - dias * UM_DIA).toISOString())
      .order('atualizado_em', { ascending: false }).limit(quantidade);
  const [bairros, consulta, comDestaque, categorias] = await Promise.all([
    listarBairros(cidade),
    lista,
    locais().eq('em_destaque', true).order('nome'),
    supabase.from('categorias').select('id,nome').eq('cidade', cidade).eq('entidade', 'local').order('nome'),
  ]);
  const opcoes = categorias.data ?? [];
  const inicial: ValoresLocal = {
    nome: '', tipo: 'comercio', bairro: bairros[0]?.slug ?? '', categoria: opcoes[0]?.nome ?? '',
    descricao: '', endereco: '', telefone: '', whatsapp: '', coordenadas: '', horario: '',
    site: '', instagram: '', imagem: '', status: 'pendente', emDestaque: 'false',
    posicaoDestaque: '', rotuloDestaque: '',
    plano: 'basico', ativo: 'true',
  };
  const destaques = [...(comDestaque.data ?? [])]
    .sort((a, b) => (a.ordem_destaque ?? Number.POSITIVE_INFINITY) - (b.ordem_destaque ?? Number.POSITIVE_INFINITY)
      || a.nome.localeCompare(b.nome, 'pt'));

  return (
    <main className="painel-admin">
      <Link className="voltar" href={`/painel/${cidade}`}>← Painel da cidade</Link>
      <header className="cabecalho-painel">
        <span className="secao-etiqueta">Cadastro e revisão</span>
        <h1>Estabelecimentos e locais públicos</h1>
        <p>Cadastre um local, marque sua localização no mapa e publique quando estiver pronto.</p>
      </header>
      <nav className="atalhos-painel" aria-label="Gestão da cidade">
        <Link href={`/painel/${cidade}`}>Bairros e zonas</Link>
        <Link href={`/painel/${cidade}/eventos`}>Gerenciar eventos</Link>
        <Link href={`/painel/${cidade}/categorias`}>Gerenciar categorias</Link>
        <Link href="#ranking">Destaques e ranking</Link>
        <Link href="#cadastros">{busca ? 'Resultados da busca' : 'Cadastros recentes'}</Link>
      </nav>
      {filtro.estado === 'local-excluido' && <p className="mensagem-painel sucesso" role="status">Local excluído.</p>}
      {filtro.estado === 'erro' && <p className="mensagem-painel erro" role="alert">Não foi possível concluir a operação. Confira suas permissões e tente novamente.</p>}
      {(consulta.error || categorias.error) && (
        <p className="mensagem-painel erro" role="alert">
          {explicarErroSupabase(consulta.error ?? categorias.error!, 'carregar formulário e locais')}
          {' '}Execute as migrações 008 e 009 para habilitar categorias e destaques.
        </p>
      )}
      {!categorias.error && !opcoes.length && (
        <p className="mensagem-painel aviso">Crie ao menos uma categoria antes de cadastrar locais.
          {' '}<Link href={`/painel/${cidade}/categorias`}>Criar categoria</Link>
        </p>
      )}
      {destaques.length > 0 && (
        <section className="editor-painel" id="ranking">
          <div className="painel-destaques">
            <h3>Destaques ativos <span className="contador-painel">{destaques.length}</span></h3>
            <ol className="lista-destaques-admin">
              {destaques.map((local) => (
                <li key={local.id}>
                  <span>
                    <strong>{local.ordem_destaque ? `#${local.ordem_destaque} · ` : ''}{local.nome}</strong>
                    <small>{local.bairro} · {local.categoria}{local.rotulo_destaque ? ` · ${local.rotulo_destaque}` : ''}</small>
                  </span>
                  <EditarRankingRapido acao={salvarOrdemDestaque.bind(null, cidade, local.id)}
                    posicao={local.ordem_destaque} />
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
      {!destaques.length && <p className="ajuda-form" id="ranking">Ainda não há locais em destaque no ranking.</p>}
      <section className="editor-painel">
        <h2>Novo cadastro</h2>
        {!categorias.error && opcoes.length > 0 && (
          <FormLocal acao={salvarLocal.bind(null, cidade, null)} bairros={bairros}
            categorias={opcoes.map((categoria) => categoria.nome)} inicial={inicial} modo="criar" />
        )}
      </section>
      <section className="editor-painel" id="cadastros">
        <h2>{busca ? 'Resultado da busca' : 'Adicionados ou editados recentemente'}
          {' '}<span className="contador-painel">{consulta.data?.length ?? '—'}</span></h2>
        <form className="filtro-recentes" method="get">
          <label>Período
            <select name="dias" defaultValue={dias} key={`d${dias}`}>
              {PERIODOS.map((d) => <option key={d} value={d}>Últimos {d} dias</option>)}
            </select>
          </label>
          <label>Mostrar até
            <select name="qtd" defaultValue={quantidade} key={`q${quantidade}`}>
              {QUANTIDADES.map((q) => <option key={q} value={q}>{q} cadastros</option>)}
            </select>
          </label>
          <label className="campo-busca">Procurar um cadastro mais antigo
            <input type="search" name="busca" defaultValue={busca} key={busca} placeholder="Nome do local" />
          </label>
          <button>Atualizar lista</button>
        </form>
        {!consulta.error && !consulta.data?.length && (
          <p>{busca ? 'Nenhum cadastro com esse nome.' : `Nada foi adicionado ou editado nos últimos ${dias} dias.`}</p>
        )}
        {consulta.data?.map((local) => {
          const valores: ValoresLocal = {
            nome: local.nome, tipo: local.tipo, bairro: local.bairro, categoria: local.categoria,
            descricao: local.descricao, endereco: local.endereco, telefone: local.telefone ?? '',
            whatsapp: local.whatsapp ?? '', coordenadas: `${local.lat}, ${local.lon}`,
            horario: local.horario_texto ?? (local.aberto_24h ? 'Aberto 24 horas'
              : local.abre && local.fecha ? `${local.abre.slice(0, 5)} às ${local.fecha.slice(0, 5)}` : ''),
            site: local.site ?? '', instagram: local.instagram ?? '', imagem: local.imagem ?? '',
            status: local.status, emDestaque: local.em_destaque ? 'true' : 'false',
            posicaoDestaque: local.ordem_destaque?.toString() ?? '',
            rotuloDestaque: local.rotulo_destaque ?? '',
            plano: 'basico', ativo: 'true',
          };
          const bairroNome = bairros.find((bairro) => bairro.slug === local.bairro)?.nome ?? local.bairro;
          return (
            <details className="registro-painel" key={local.id}>
              <summary>
                <span><strong>{local.nome}</strong><small>{bairroNome} · {local.categoria}
                  {` · ${new Date(local.atualizado_em).toLocaleDateString('pt-BR', { timeZone: 'America/Fortaleza' })}`}
                  {local.em_destaque && ` · ${local.rotulo_destaque || 'Destaque'}${local.ordem_destaque ? ` #${local.ordem_destaque}` : ''}`}
                </small></span>
                <span className={`status-painel ${local.status}`}>{local.status}</span>
              </summary>
              <FormLocal acao={salvarLocal.bind(null, cidade, local.id)} bairros={bairros}
                categorias={opcoes.map((categoria) => categoria.nome)} inicial={valores} modo="editar" />
              <div className="form-excluir">
                <ConfirmarExclusao acao={excluirLocal.bind(null, cidade, local.id)} item="local"
                  aviso="Os favoritos, avaliações e outros registros vinculados também serão removidos." />
              </div>
            </details>
          );
        })}
      </section>
    </main>
  );
}
