import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { cache } from 'react';
import { SUPABASE_ATIVO } from './supabase/config';
import { clientePublico } from './supabase/publico';
import type { EventoLocal, LocalComercial } from './tipos';

interface DadosLocalPublico extends LocalComercial {
  em_destaque?: boolean;
  ordem_destaque?: number | null;
  rotulo_destaque?: string | null;
  ativo?: boolean;
  plano?: 'basico' | 'destaque' | 'premium';
  foto?: string;
  imagem?: string;
  instagram?: string;
  site?: string;
}

const lerLocaisExemplo = cache(async (cidade: string): Promise<LocalComercial[]> => {
  try {
    const dados = await readFile(path.join(process.cwd(), 'dados', 'cidades', cidade, 'locais.json'), 'utf8');
    return JSON.parse(dados) as LocalComercial[];
  } catch {
    return [];
  }
});

export async function listarLocais(cidade: string): Promise<LocalComercial[]> {
  if (!SUPABASE_ATIVO) return lerLocaisExemplo(cidade);
  const db = clientePublico();
  let resultado = await db.from('locais')
    .select('id,tipo,bairro,nome,categoria,descricao,endereco,telefone,whatsapp,lat,lon,abre,fecha,dias,aberto_24h,oficial,em_destaque,ordem_destaque,rotulo_destaque,imagem,site,instagram')
    .eq('cidade', cidade).eq('status', 'aprovado').order('nome');
  if (resultado.error && ['42703', 'PGRST204'].includes(resultado.error.code ?? '')) {
    const legado = await db.from('locais')
      .select('id,tipo,bairro,nome,categoria,descricao,endereco,telefone,whatsapp,lat,lon,abre,fecha,dias,aberto_24h,oficial')
      .eq('cidade', cidade).eq('status', 'aprovado').order('nome');
    if (legado.error) {
      console.warn('Não li os locais do Supabase:', legado.error.message);
      return [];
    }
    return (legado.data as LocalComercial[]).map((local) => ({
      ...local, isFeatured: false, featuredRank: null, featuredLabel: undefined,
      destaque: false, plano: 'basico', ativo: true,
    }));
  }
  const { data, error } = resultado;
  if (error) {
    console.warn('Não li os locais do Supabase:', error.message);
    return [];
  }
  return (data as DadosLocalPublico[]).map((local) => ({
    ...local,
    isFeatured: Boolean(local.em_destaque),
    featuredRank: local.ordem_destaque == null ? null : Number(local.ordem_destaque),
    featuredLabel: local.rotulo_destaque ?? undefined,
    destaque: Boolean(local.em_destaque),
    plano: local.plano ?? 'basico',
    ativo: local.ativo !== false,
    foto: local.foto ?? local.imagem,
    instagram: local.instagram,
    site: local.site,
  }));
}

export async function listarEventos(cidade: string): Promise<EventoLocal[]> {
  if (!SUPABASE_ATIVO) return [];
  const { data, error } = await clientePublico()
    .from('eventos')
    .select('id,bairro,nome,categoria,descricao,inicio,fim,endereco,lat,lon,oficial')
    .eq('cidade', cidade)
    .eq('status', 'aprovado')
    .gte('inicio', new Date().toISOString())
    .order('inicio');
  if (error) {
    console.warn('Não li os eventos do Supabase:', error.message);
    return [];
  }
  return data as EventoLocal[];
}
