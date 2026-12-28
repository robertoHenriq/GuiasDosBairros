'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { lerGeometrias } from '@/lib/bairros';
import { CATEGORIAS } from '@/lib/categorias';
import { buscarCidade } from '@/lib/cidades';
import { contem } from '@/lib/geo';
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

export type ValoresPonto = Record<
  'nome' | 'categoria' | 'tags' | 'coordenadas' | 'horario' | 'descricao', string>;
export interface EstadoPonto { erro?: string; ok?: boolean; valores?: ValoresPonto; }

export async function salvarPonto(
  cidade: string, slug: string, id: number | null, _anterior: EstadoPonto, form: FormData,
): Promise<EstadoPonto> {
  const { supabase, pode } = await exigirLogin();
  const campo = (n: string) => String(form.get(n) ?? '').trim();
  const valores: ValoresPonto = {
    nome: campo('nome'), categoria: campo('categoria'), tags: campo('tags'),
    coordenadas: campo('coordenadas'), horario: campo('horario'), descricao: campo('descricao'),
  };
  const falha = (erro: string) => ({ erro, valores }); // devolve o que foi digitado
  if (!buscarCidade(cidade) || !pode(cidade)) return falha('Sem permissão para esta cidade.');
  if (valores.nome.length < 2) return falha('Informe o nome.');
  if (!CATEGORIAS.includes(valores.categoria)) return falha('Escolha a categoria.');

  // formato copiado do Google Maps: "-7.11510, -34.82310"
  const m = valores.coordenadas.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return falha('Coordenadas inválidas. Exemplo de formato: -7.11510, -34.82310');
  const [lat, lon] = [Number(m[1]), Number(m[2])];
  const area = (await lerGeometrias(cidade)).features.find((f) => f.properties.slug === slug);
  if (!area || !contem(area.geometry, lon, lat)) {
    return falha('Essas coordenadas ficam fora do bairro. Confira o local ou abra o bairro certo.');
  }

  const dados = {
    cidade, bairro: slug, nome: valores.nome, categoria: valores.categoria, lat, lon,
    horario: valores.horario || null, descricao: valores.descricao,
    tags: valores.tags.split(',').map((t) => t.trim()).filter(Boolean),
  };
  const { data, error } = id === null
    ? await supabase.from('pontos').insert(dados).select('id')
    : await supabase.from('pontos').update(dados).eq('id', id).eq('cidade', cidade).select('id');
  if (error || !data.length) {
    console.error(error?.message ?? 'nenhuma linha gravada');
    return falha('Não foi possível salvar. Confira os campos e tente de novo.');
  }
  revalidatePath('/[cidade]', 'layout');
  revalidatePath(`/painel/${cidade}/${slug}`);
  return { ok: true, valores: id === null ? undefined : valores };
}

export async function excluirPonto(cidade: string, slug: string, id: number) {
  const { supabase, pode } = await exigirLogin();
  if (!pode(cidade)) redirect('/painel');
  const { error } = await supabase.from('pontos').delete().eq('id', id).eq('cidade', cidade);
  if (error) console.error(error.message);
  revalidatePath('/[cidade]', 'layout');
  redirect(`/painel/${encodeURIComponent(cidade)}/${encodeURIComponent(slug)}?estado=${error ? 'erro' : 'salvo'}`);
}

export async function sair() {
  await (await clienteServidor()).auth.signOut();
  redirect('/entrar');
}
