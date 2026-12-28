import { redirect } from 'next/navigation';
import { SUPABASE_ATIVO } from './config';
import { clienteServidor } from './servidor';

/** Exige login. Devolve pode(cidade) para a interface; quem garante de fato é o banco. */
export async function exigirLogin() {
  if (!SUPABASE_ATIVO) redirect('/entrar');
  const supabase = await clienteServidor();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims.sub;
  if (!id) redirect('/entrar');
  const { data: perfil } = await supabase.from('perfis').select('papel, cidade').eq('id', id).maybeSingle();
  const pode = (cidade: string) =>
    perfil?.papel === 'admin' || (perfil?.papel === 'gestor' && perfil.cidade === cidade);
  return { supabase, pode };
}
