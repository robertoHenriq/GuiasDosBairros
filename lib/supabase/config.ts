export const URL_SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const CHAVE_PUBLICA = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
/** Sem as chaves, o site funciona só com os arquivos e o painel fica desligado. */
export const SUPABASE_ATIVO = Boolean(URL_SUPABASE && CHAVE_PUBLICA);
