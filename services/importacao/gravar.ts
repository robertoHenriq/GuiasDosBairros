/** Envia ao banco. A proteção de cadastros manuais e pagos está na função SQL (migração 007). */
import { createClient } from '@supabase/supabase-js';
import type { NormalizedCompany } from '../../lib/tipos';

export async function gravar(cidade: string, empresas: NormalizedCompany[], aprovar: boolean) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, chave = process.env.SUPABASE_SECRET_KEY;
  if (!url || !chave) throw new Error('Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY.');
  const banco = createClient(url, chave, { auth: { persistSession: false } });
  const { data, error } = await banco.rpc('importar_empresas', { p_cidade: cidade, itens: empresas, aprovar });
  if (error) throw new Error(error.message);
  return data as Record<'novas' | 'atualizadas' | 'protegidas' | 'ignoradas', number>;
}

/** Alternativa sem chave secreta: um SQL para colar no SQL Editor. */
export function comoSql(cidade: string, empresas: NormalizedCompany[], aprovar: boolean) {
  const json = JSON.stringify(empresas);
  let marca = '$imp$';
  while (json.includes(marca)) marca = marca.replace('imp', 'impx');
  return `select public.importar_empresas('${cidade.replaceAll("'", "''")}', ${marca}${json}${marca}::jsonb, ${aprovar});\n`;
}
