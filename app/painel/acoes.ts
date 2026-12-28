'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { exigirLogin } from '@/lib/supabase/editor';
import { clienteServidor } from '@/lib/supabase/servidor';

const texto = (v: unknown) => String(v ?? '').trim() || null;

async function gravar(cidade: string, slug: string, dados: Record<string, unknown>) {
  const { supabase, pode } = await exigirLogin();
  const destino = `/painel/${encodeURIComponent(cidade)}/${encodeURIComponent(slug)}`;
  if (!pode(cidade)) redirect('/painel');
  const { error } = await supabase.from('conteudo_bairro')
    .upsert({ ...dados, cidade, slug }, { onConflict: 'cidade,slug' });
  if (error) {
    console.error(error.message);
    redirect(`${destino}?estado=erro`);
  }
  revalidatePath('/[cidade]', 'layout'); // atualiza as páginas públicas
  redirect(`${destino}?estado=salvo`);
}

export async function salvar(cidade: string, slug: string, form: FormData) {
  await gravar(cidade, slug, {
    descricao: texto(form.get('descricao')),
    historia: texto(form.get('historia')),
    zona: texto(form.get('zona')),
    curiosidades: String(form.get('curiosidades') ?? '').split('\n').map((l) => l.trim()).filter(Boolean),
  });
}

export async function restaurar(cidade: string, slug: string, id: number) {
  const { supabase } = await exigirLogin();
  const { data } = await supabase.from('historico_conteudo')
    .select('dados').eq('id', id).eq('cidade', cidade).eq('slug', slug).single();
  if (!data) redirect('/painel');
  const { descricao, historia, curiosidades, zona } = data.dados;
  await gravar(cidade, slug, { descricao, historia, curiosidades, zona });
}

export async function sair() {
  await (await clienteServidor()).auth.signOut();
  redirect('/entrar');
}
