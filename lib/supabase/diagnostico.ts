interface ErroSupabase { code?: string; message: string }

export function explicarErroSupabase(erro: ErroSupabase, operacao: string) {
  const detalhe = `Supabase (${erro.code ?? 'sem código'}): ${erro.message}`;
  if (erro.code === '42P01' || erro.code === 'PGRST205') {
    return `A tabela necessária não existe. Aplique as migrações Supabase pendentes, incluindo a 008. ${detalhe}`;
  }
  if (erro.code === '42703' || erro.code === 'PGRST204') {
    return `Faltam colunas do painel. Aplique as migrações 008_painel_eventos_categorias.sql e 009_zonas_destaques.sql no Supabase usado pelo site. ${detalhe}`;
  }
  if (erro.code === '42501') {
    return `A operação não foi autorizada. Confira se sua conta é admin ou gestora da cidade e se as políticas RLS estão aplicadas. ${detalhe}`;
  }
  return `Não foi possível ${operacao}. ${detalhe}`;
}
