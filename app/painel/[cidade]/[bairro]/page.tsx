import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { lerConteudo, listarBairros } from '@/lib/bairros';
import { buscarCidade } from '@/lib/cidades';
import { exigirLogin } from '@/lib/supabase/editor';
import { restaurar, salvar } from '../../acoes';

export const metadata: Metadata = { title: 'Editar bairro', robots: { index: false } };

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

  const [atual, { data: versoes }, { estado }] = await Promise.all([
    lerConteudo(cidade, slug),
    supabase.from('historico_conteudo').select('id, editado_em, editado_por, dados')
      .eq('cidade', cidade).eq('slug', slug).order('id', { ascending: false }).limit(20),
    searchParams,
  ]);

  return (
    <main className="formulario">
      <Link href="/painel">← Painel</Link>
      <h1>{bairro.nome}</h1>
      {estado === 'salvo' && <p role="status">Alterações salvas.</p>}
      {estado === 'erro' && <p role="alert">Não foi possível salvar. Confira os tamanhos e tente de novo.</p>}
      <form action={salvar.bind(null, cidade, slug)} key={versoes?.[0]?.id}>
        <label>Descrição curta<textarea name="descricao" rows={3} maxLength={1000} defaultValue={atual.descricao} /></label>
        <label>História<textarea name="historia" rows={10} maxLength={20000} defaultValue={atual.historia} /></label>
        <label>Curiosidades (uma por linha)<textarea name="curiosidades" rows={4} defaultValue={atual.curiosidades?.join('\n')} /></label>
        <label>Zona<input name="zona" maxLength={40} defaultValue={atual.zona} /></label>
        <button>Salvar e publicar</button>
      </form>

      <h2>Versões salvas</h2>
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
