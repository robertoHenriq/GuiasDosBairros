import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Painel', robots: { index: false } };

export default async function Painel() {
  if (process.env.GITHUB_PAGES === 'true') {
    return (
      <main className="formulario">
        <h1>Painel indisponível</h1>
        <p>A edição de conteúdo precisa da versão com servidor.</p>
      </main>
    );
  }
  const { default: PainelServidor } = await import('./PainelServidor');
  return <PainelServidor />;
}
