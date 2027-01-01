import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { lerConteudo, listarBairros } from '@/lib/bairros';
import { buscarCidade } from '@/lib/cidades';
import { exigirLogin } from '@/lib/supabase/editor';
import ConfirmarExclusao from '@/components/ConfirmarExclusao';
import FormPonto from '@/components/FormPonto';
import { excluirPonto, restaurar, salvar, salvarPonto } from '../../acoes';

interface Props {
  params: Promise<{ cidade: string; bairro: string }>;
  searchParams: Promise<{ estado?: string }>;
}

export default async function Editar({ params, searchParams }: Props) {
  const { cidade, bairro: slug } = await params;
  const { supabase, pode } = await exigirLogin();
  if (!pode(cidade)) redirect('/painel');
  if (!buscarCidade(cidade)) notFound();
  const bairro = (await listarBairros(cidade)).find((b) => b.slug === slug);
  if (!bairro) notFound();

  const [atual, { data: versoes }, pontos, categorias, { estado }] = await Promise.all([
    lerConteudo(cidade, slug),
    supabase.from('historico_conteudo').select('id, editado_em, editado_por, dados')
      .eq('cidade', cidade).eq('slug', slug).order('id', { ascending: false }).limit(20),
    supabase.from('pontos').select('*').eq('cidade', cidade).eq('bairro', slug).order('nome'),
    supabase.from('categorias').select('nome').eq('cidade', cidade).eq('entidade', 'ponto').order('nome'),
    searchParams,
  ]);

  return (
    <main className="formulario">
      <Link href="/painel">← Painel</Link>
      <h1>{bairro.nome}</h1>
      <nav className="atalhos-painel" aria-label="Gestão da cidade">
        <Link href={`/painel/${cidade}`}>Bairros e zonas</Link>
        <Link href={`/painel/${cidade}/locais`}>Estabelecimentos e locais</Link>
        <Link href={`/painel/${cidade}/eventos`}>Eventos</Link>
        <Link href={`/painel/${cidade}/categorias`}>Categorias</Link>
        <Link href={`/painel/${cidade}/locais#ranking`}>Destaques e ranking</Link>
      </nav>
      {estado === 'salvo' && <p role="status">Alterações salvas.</p>}
      {estado === 'erro' && <p role="alert">Não foi possível salvar. Confira os tamanhos e tente de novo.</p>}
      <form action={salvar.bind(null, cidade, slug)} key={versoes?.[0]?.id}>
        <label>Descrição curta<textarea name="descricao" rows={3} maxLength={1000} defaultValue={atual.descricao} /></label>
        <fieldset className="grupo-form">
          <legend>História completa do bairro</legend>
          <small>Conte a origem, marcos históricos e mudanças da região em até 20.000 caracteres.</small>
          <label>Texto da história<textarea name="historia" rows={12} maxLength={20000} defaultValue={atual.historia} /></label>
        </fieldset>
        <label>Curiosidades (uma por linha)<textarea name="curiosidades" rows={4} defaultValue={atual.curiosidades?.join('\n')} /></label>
        <label>Zona<input name="zona" maxLength={40} defaultValue={atual.zona} /></label>
        <fieldset className="grupo-form">
          <legend>Bandeira e galeria de fotos</legend>
          <input type="hidden" name="bandeira_atual" value={atual.bandeira ?? ''} />
          <input type="hidden" name="fotos_existentes" value={JSON.stringify(atual.fotos ?? [])} />
          {atual.bandeira && <p><strong>Bandeira atual:</strong> {atual.bandeira}</p>}
          <label>Bandeira do bairro (JPG, PNG ou WebP, até 5 MB)
            <input type="file" name="bandeira_upload" accept="image/jpeg,image/png,image/webp" />
          </label>
          {[0, 1, 2].map((i) => (
            <div className="campos-painel" key={i}>
              <label>Nova foto {i + 1}
                <input type="file" name={`foto_${i}`} accept="image/jpeg,image/png,image/webp" />
              </label>
              <label>Legenda da foto
                <input name={`foto_legenda_${i}`} maxLength={300} />
              </label>
              <label>Crédito/fonte
                <input name={`foto_credito_${i}`} maxLength={300} />
              </label>
            </div>
          ))}
          {atual.fotos?.length ? <p><strong>Galeria atual:</strong> {atual.fotos.map((foto) => foto.arquivo).join(', ')}</p> : null}
        </fieldset>
        <button>Salvar e publicar</button>
      </form>

      <h2>Pontos turísticos e culturais</h2>
      {pontos.error && <p role="alert">Não li os pontos. Execute supabase/migrations/002_pontos.sql.</p>}
      {categorias.error && <p role="alert">Não foi possível carregar as categorias. Execute a migração 008.</p>}
      {pontos.data?.map((p) => (
        <details key={p.id}>
          <summary>{p.nome} <small>({p.categoria})</small></summary>
          <FormPonto acao={salvarPonto.bind(null, cidade, slug, p.id)} botao="Salvar ponto" inicial={{
            nome: p.nome, categoria: p.categoria, tags: p.tags.join(', '), coordenadas: `${p.lat}, ${p.lon}`,
            horario: p.horario ?? '', descricao: p.descricao,
            emDestaque: p.em_destaque ? 'true' : 'false',
            posicaoDestaque: p.ordem_destaque?.toString() ?? '',
            rotuloDestaque: p.rotulo_destaque ?? '',
          }} categorias={(categorias.data ?? []).map((categoria) => categoria.nome)} />
          <div className="form-excluir">
            <ConfirmarExclusao acao={excluirPonto.bind(null, cidade, slug, p.id)} item="ponto" />
          </div>
        </details>
      ))}
      <details>
        <summary>+ Adicionar ponto</summary>
        <FormPonto acao={salvarPonto.bind(null, cidade, slug, null)} botao="Adicionar" key={pontos.data?.length}
          categorias={(categorias.data ?? []).map((categoria) => categoria.nome)} />
      </details>

      <h2>Versões salvas do texto</h2>
      {!versoes?.length && <p>Nenhuma ainda.</p>}
      {versoes?.map((v) => (
        <form key={v.id} action={restaurar.bind(null, cidade, slug, v.id)} className="versao">
          <span>
            {new Date(v.editado_em).toLocaleString('pt-BR', { timeZone: 'America/Fortaleza' })}
            {' · usuário '}{v.editado_por?.slice(0, 8) ?? 'sistema'}
            <small>{v.dados.descricao?.slice(0, 80)}</small>
          </span>
          <button>Restaurar</button>
        </form>
      ))}
    </main>
  );
}
