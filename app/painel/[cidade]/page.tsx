import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { listarBairros } from '@/lib/bairros';
import { buscarCidade } from '@/lib/cidades';
import { exigirLogin } from '@/lib/supabase/editor';

export const metadata = { title: 'Painel da cidade', robots: { index: false } };

interface Props { params: Promise<{ cidade: string }> }

export default async function PainelCidade({ params }: Props) {
  const { cidade } = await params;
  const configuracaoCidade = buscarCidade(cidade);
  if (!configuracaoCidade) notFound();
  const { pode } = await exigirLogin();
  if (!pode(cidade)) redirect('/painel');
  const bairros = await listarBairros(cidade);

  return (
    <main className="painel-admin">
      <Link className="voltar" href="/painel">← Todas as cidades</Link>
      <header className="cabecalho-painel">
        <span className="secao-etiqueta">Área de edição</span>
        <h1>{configuracaoCidade.nome}</h1>
        <p>Escolha uma área para cadastrar informações ou editar o conteúdo já publicado.</p>
      </header>
      <nav className="atalhos-painel" aria-label={`Gerenciar conteúdo de ${configuracaoCidade.nome}`}>
        <Link href={`/painel/${cidade}/locais`}><strong>Estabelecimentos e locais</strong><small>Cadastre e edite com localização no mapa</small></Link>
        <Link href={`/painel/${cidade}/eventos`}><strong>Eventos</strong><small>Organize a agenda e as datas</small></Link>
        <Link href={`/painel/${cidade}/categorias`}><strong>Categorias</strong><small>Crie e renomeie opções compartilhadas</small></Link>
      </nav>
      <section className="editor-painel">
        <h2>Bairros e pontos turísticos</h2>
        <p>Abra um bairro para atualizar sua descrição e cadastrar pontos turísticos e culturais.</p>
        <ul className="lista bairros-painel">
          {bairros.map((bairro) => (
            <li key={bairro.slug}>
              <Link href={`/painel/${cidade}/${bairro.slug}`}>{bairro.nome}</Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
