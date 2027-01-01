import Link from 'next/link';
import { listarBairros } from '@/lib/bairros';
import { CIDADES } from '@/lib/cidades';
import { exigirLogin } from '@/lib/supabase/editor';
import { sair } from './acoes';

export default async function PainelServidor() {
  const { pode } = await exigirLogin();
  const cidades = await Promise.all(CIDADES.filter((c) => pode(c.slug))
    .map(async (c) => ({ ...c, bairros: await listarBairros(c.slug) })));

  return (
    <main className="formulario">
      <h1>Painel de conteúdo</h1>
      <p>Escolha o que quer atualizar. As mudanças publicadas aparecem no guia da cidade.</p>
      <form action={sair}><button>Sair</button></form>
      {!cidades.length && <p>Sua conta ainda não tem permissão para editar. Fale com o administrador.</p>}
      {cidades.map((c) => (
        <section key={c.slug}>
          <header className="cabecalho-painel">
            <span className="secao-etiqueta">Área de edição</span>
            <h2>{c.nome}</h2>
          </header>
          <nav className="atalhos-painel" aria-label={`Gerenciar conteúdo de ${c.nome}`}>
            <Link href={`/painel/${c.slug}/locais`}><strong>Estabelecimentos e locais</strong><small>Cadastrar, editar endereço e localização</small></Link>
            <Link href={`/painel/${c.slug}/eventos`}><strong>Eventos</strong><small>Criar agenda, datas e publicações</small></Link>
            <Link href={`/painel/${c.slug}/categorias`}><strong>Categorias</strong><small>Criar e renomear opções dos formulários</small></Link>
          </nav>
          <h3>Bairros e pontos turísticos</h3>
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
