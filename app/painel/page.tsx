import type { Metadata } from 'next';
import Link from 'next/link';
import { listarBairros } from '@/lib/bairros';
import { CIDADES } from '@/lib/cidades';
import { exigirLogin } from '@/lib/supabase/editor';
import { sair } from './acoes';

export const metadata: Metadata = { title: 'Painel', robots: { index: false } };

export default async function Painel() {
  const { pode } = await exigirLogin();
  const cidades = await Promise.all(CIDADES.filter((c) => pode(c.slug))
    .map(async (c) => ({ ...c, bairros: await listarBairros(c.slug) })));

  return (
    <main className="formulario">
      <h1>Painel de conteúdo</h1>
      <form action={sair}><button>Sair</button></form>
      {!cidades.length && <p>Sua conta ainda não tem permissão para editar. Fale com o administrador.</p>}
      {cidades.map((c) => (
        <section key={c.slug}>
          <h2>{c.nome}</h2>
          <ul className="lista">
            {c.bairros.map((b) => (
              <li key={b.slug}><Link href={`/painel/${c.slug}/${b.slug}`}>{b.nome}</Link></li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
