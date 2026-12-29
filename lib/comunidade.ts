import { SUPABASE_ATIVO } from './supabase/config';
import { clientePublico } from './supabase/publico';
import type { EventoLocal, LocalComercial } from './tipos';

export async function listarLocais(cidade: string): Promise<LocalComercial[]> {
  if (!SUPABASE_ATIVO) return [];
  const { data, error } = await clientePublico()
    .from('locais')
    .select('id,bairro,nome,categoria,descricao,endereco,telefone,whatsapp,lat,lon,abre,fecha,dias,aberto_24h,oficial')
    .eq('cidade', cidade)
    .eq('status', 'aprovado')
    .order('nome');
  if (error) {
    console.warn('Não li os locais do Supabase:', error.message);
    return [];
  }
  return data as LocalComercial[];
}

export async function listarEventos(cidade: string): Promise<EventoLocal[]> {
  if (!SUPABASE_ATIVO) return [];
  const { data, error } = await clientePublico()
    .from('eventos')
    .select('id,bairro,nome,descricao,inicio,fim,endereco,lat,lon,oficial')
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
