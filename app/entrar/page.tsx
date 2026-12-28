import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SUPABASE_ATIVO } from '@/lib/supabase/config';
import { clienteServidor } from '@/lib/supabase/servidor';

export const metadata: Metadata = { title: 'Entrar', robots: { index: false } };

async function entrar(form: FormData) {
  'use server';
  const supabase = await clienteServidor();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get('email')), password: String(form.get('senha')),
  });
  redirect(error ? '/entrar?erro=1' : '/painel');
}

export default async function Entrar({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return (
    <main className="formulario">
      <h1>Entrar</h1>
      {!SUPABASE_ATIVO && <p>O painel está desligado. Veja docs/SUPABASE.md.</p>}
      {erro && <p role="alert">E-mail ou senha incorretos.</p>}
      <form action={entrar}>
        <label>E-mail<input type="email" name="email" required autoComplete="email" /></label>
        <label>Senha<input type="password" name="senha" required autoComplete="current-password" /></label>
        <button disabled={!SUPABASE_ATIVO}>Entrar</button>
      </form>
    </main>
  );
}
