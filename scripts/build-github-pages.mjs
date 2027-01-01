import { spawnSync } from 'node:child_process';
import { copyFile, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const proxy = path.join(raiz, 'proxy.ts');
const proxyDesativado = `${proxy}.pages-disabled`;
const paginaEntrar = path.join(raiz, 'app', 'entrar', 'page.tsx');
const paginaPainel = path.join(raiz, 'app', 'painel', 'page.tsx');
const paginaEditor = path.join(raiz, 'app', 'painel', '[cidade]', '[bairro]', 'page.tsx');
const substitutos = new Map([
  [paginaEntrar, `import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Painel indisponível', robots: { index: false } };

export default function Entrar() {
  return <main className="formulario"><h1>Painel indisponível</h1><p>Esta versão pública não oferece login ou edição de conteúdo.</p></main>;
}
`],
  [paginaPainel, `import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Painel indisponível', robots: { index: false } };

export default function Painel() {
  return <main className="formulario"><h1>Painel indisponível</h1><p>Esta versão pública não oferece login ou edição de conteúdo.</p></main>;
}
`],
]);
const rotasDeServidor = [
  ...['empresas/[cidade]', 'google/[cidade]', 'google-foto', 'importar/[provedor]']
    .map((r) => path.join(raiz, 'app', 'api', ...r.split('/'), 'route.ts')),
  // páginas do painel que precisam de servidor (ficam fora da versão estática)
  ...['', 'categorias', 'eventos', 'locais']
    .map((r) => path.join(raiz, 'app', 'painel', '[cidade]', r, 'page.tsx')),
];
const rotasMovidas = [];
const originais = new Map();
let proxyMovido = false;
let editorMovido = false;
const repositorio = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? 'GuiasDosBairros';
const proprietario = process.env.GITHUB_REPOSITORY_OWNER ?? 'robertoHenriq';
const ambiente = {
  ...process.env,
  GITHUB_PAGES: 'true',
  NEXT_PUBLIC_BASE_PATH: process.env.NEXT_PUBLIC_BASE_PATH ?? `/${repositorio}`,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL
    ?? `https://${proprietario}.github.io/${repositorio}`,
  NEXT_PUBLIC_SUPABASE_URL: '',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '',
  NEXT_PUBLIC_ESTATICO: 'true',
  NEXT_PUBLIC_GOOGLE_PLACES: '',
};

try {
  await rename(proxy, proxyDesativado);
  proxyMovido = true;
  for (const rota of rotasDeServidor) {
    await rename(rota, `${rota}.pages-disabled`);
    rotasMovidas.push(rota);
  }
  for (const [arquivo, substituto] of substitutos) {
    originais.set(arquivo, await readFile(arquivo));
    await writeFile(arquivo, substituto);
  }
  originais.set(paginaEditor, await readFile(paginaEditor));
  await rename(paginaEditor, `${paginaEditor}.pages-disabled`);
  editorMovido = true;

  const comandos = [
    [path.join(raiz, 'scripts', 'validar-dados.mjs'), []],
    [path.join(raiz, 'node_modules', 'next', 'dist', 'bin', 'next'), ['build']],
  ];
  for (const [arquivo, argumentos] of comandos) {
    const resultado = spawnSync(process.execPath, [arquivo, ...argumentos], {
      cwd: raiz,
      env: ambiente,
      stdio: 'inherit',
    });
    if (resultado.error) throw resultado.error;
    process.exitCode = resultado.status ?? 1;
    if (process.exitCode !== 0) break;
  }
  if (process.exitCode === 0) {
    const diretorioMapa = path.join(raiz, 'out', 'api', 'mapa');
    for (const arquivo of await readdir(diretorioMapa)) {
      if (/^[A-Z]{2}$/.test(arquivo)) {
        await copyFile(path.join(diretorioMapa, arquivo), path.join(diretorioMapa, `${arquivo}.json`));
      }
    }
  }
} finally {
  for (const [arquivo, conteudo] of originais) {
    if (arquivo === paginaEditor) {
      if (editorMovido) await rename(`${paginaEditor}.pages-disabled`, paginaEditor);
    } else {
      await writeFile(arquivo, conteudo);
    }
  }
  for (const rota of rotasMovidas) await rename(`${rota}.pages-disabled`, rota);
  if (proxyMovido) await rename(proxyDesativado, proxy);
}
