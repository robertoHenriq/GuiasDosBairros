import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import EditarRankingRapido from '@/components/EditarRankingRapido';
import FormLocal from '@/components/FormLocal';
import { listarBairros } from '@/lib/bairros';
import { buscarCidade } from '@/lib/cidades';
import { explicarErroSupabase } from '@/lib/supabase/diagnostico';
import { exigirLogin } from '@/lib/supabase/editor';
import { salvarLocal, salvarOrdemDestaque, type ValoresLocal } from '../../acoes';

export const metadata = { title: 'Gerenciar locais', robots: { index: false } };

interface Props { params: Promise<{ cidade: string }> }

export default async function LocaisPainel({ params }: Props) {
  const { cidade } = await params;
  const configuracaoCidade = buscarCidade(cidade);
  if (!configuracaoCidade) notFound();
  const { supabase, pode } = await exigirLogin();
  if (!pode(cidade)) redirect('/painel');
  const [bairros, consulta, categorias] = await Promise.all([
    listarBairros(cidade),
    supabase.from('locais')
      .select('id,bairro,tipo,nome,categoria,descricao,endereco,telefone,whatsapp,lat,lon,abre,fecha,aberto_24h,horario_texto,site,instagram,imagem,status,em_destaque,ordem_destaque,rotulo_destaque')
      .eq('cidade', cidade).order('nome'),
    supabase.from('categorias').select('id,nome').eq('cidade', cidade).eq('entidade', 'local').order('nome'),
  ]);
  const opcoes = categorias.data ?? [];
  const inicial: ValoresLocal = {
    nome: '', tipo: 'comercio', bairro: bairros[0]?.slug ?? '', categoria: opcoes[0]?.nome ?? '',
    descricao: '', endereco: '', telefone: '', whatsapp: '', coordenadas: '', horario: '',
    site: '', instagram: '', imagem: '', status: 'pendente', emDestaque: 'false',
    posicaoDestaque: '', rotuloDestaque: '',
  };
  const destaques = [...(consulta.data ?? [])].filter((local) => local.em_destaque)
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
        <Link href={`/painel/${cidade}/eventos`}>Gerenciar eventos</Link>
        <Link href={`/painel/${cidade}/categorias`}>Gerenciar categorias</Link>
      </nav>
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
        <section className="editor-painel">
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
      <section className="editor-painel">
        <h2>Novo cadastro</h2>
        {!categorias.error && opcoes.length > 0 && (
          <FormLocal acao={salvarLocal.bind(null, cidade, null)} bairros={bairros}
            categorias={opcoes.map((categoria) => categoria.nome)} inicial={inicial} modo="criar" />
        )}
      </section>
      <section className="editor-painel">
        <h2>Cadastros existentes <span className="contador-painel">{consulta.data?.length ?? '—'}</span></h2>
        {!consulta.error && !consulta.data?.length && <p>Nenhum local cadastrado nesta cidade.</p>}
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
          };
          const bairroNome = bairros.find((bairro) => bairro.slug === local.bairro)?.nome ?? local.bairro;
          return (
            <details className="registro-painel" key={local.id}>
              <summary>
                <span><strong>{local.nome}</strong><small>{bairroNome} · {local.categoria}
                  {local.em_destaque && ` · ${local.rotulo_destaque || 'Destaque'}${local.ordem_destaque ? ` #${local.ordem_destaque}` : ''}`}
                </small></span>
                <span className={`status-painel ${local.status}`}>{local.status}</span>
              </summary>
              <FormLocal acao={salvarLocal.bind(null, cidade, local.id)} bairros={bairros}
                categorias={opcoes.map((categoria) => categoria.nome)} inicial={valores} modo="editar" />
            </details>
          );
        })}
      </section>
    </main>
  );
}
