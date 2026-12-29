import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Entrar', robots: { index: false } };

export default async function Entrar({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  if (process.env.GITHUB_PAGES === 'true') {
    return (
      <main className="formulario">
        <h1>Painel indisponível</h1>
        <p>O login e a edição de conteúdo precisam da versão com servidor.</p>
      </main>
    );
  }
  const { default: EntrarServidor } = await import('./EntrarServidor');
  return <EntrarServidor searchParams={searchParams} />;
}
