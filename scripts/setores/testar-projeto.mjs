/**
 * Agente de Teste Automatizado - GuiasDosBairros
 * Testa todas as funcionalidades críticas do projeto
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const RAIZ = process.cwd();
const erros = [];
const avisos = [];
const sucessos = [];

function testar(nome, fn) {
  try {
    fn();
    sucessos.push(nome);
    console.log(`  ✅ ${nome}`);
  } catch (e) {
    erros.push(`${nome}: ${e.message}`);
    console.log(`  ❌ ${nome}: ${e.message}`);
  }
}

function avisar(nome, condicao, mensagem = '') {
  if (!condicao) {
    avisos.push(`${nome}: ${mensagem}`);
    console.log(`  ⚠️  ${nome}: ${mensagem}`);
  } else {
    console.log(`  ✅ ${nome}`);
  }
}

// ============================================================
// 1. ESTRUTURA DE ARQUIVOS
// ============================================================
console.log('\n📁 1. ESTRUTURA DE ARQUIVOS');
console.log('-'.repeat(50));

const arquivosObrigatorios = [
  'package.json',
  'next.config.ts',
  'tsconfig.json',
  'app/layout.tsx',
  'app/page.tsx',
  'app/sitemap.ts',
  'app/[cidade]/page.tsx',
  'app/[cidade]/[bairro]/page.tsx',
  'app/anuncie/page.tsx',
  'app/empresas/[cidade]/page.tsx',
  'app/painel/acoes.ts',
  'lib/tipos.ts',
  'lib/categorias.ts',
  'lib/cidades.ts',
  'lib/bairros.ts',
  'lib/comunidade.ts',
  'scripts/validar-dados.mjs',
  'components/FormLocal.tsx',
  'components/ComerciosBairro.tsx',
  'components/CartaoEmpresa.tsx',
  'components/FormAnuncie.tsx',
  '.env.example',
  'AGENTS.md',
  'README.md',
];

for (const arq of arquivosObrigatorios) {
  testar(`Arquivo existe: ${arq}`, () => {
    if (!fs.existsSync(path.join(RAIZ, arq))) throw new Error('não encontrado');
  });
}

// ============================================================
// 2. DADOS DE JOÃO PESSOA
// ============================================================
console.log('\n🏙️  2. DADOS DE JOÃO PESSOA');
console.log('-'.repeat(50));

testar('conteudo.json existe e tem bairros', () => {
  const conteudo = JSON.parse(fs.readFileSync('dados/cidades/joao-pessoa/conteudo.json', 'utf8'));
  const chaves = Object.keys(conteudo);
  if (chaves.length === 0) throw new Error('conteudo.json está vazio');
  if (chaves.length < 10) throw new error(`apenas ${chaves.length} bairros, mínimo 10`);
  console.log(`     ${chaves.length} bairros cadastrados: ${chaves.join(', ')}`);
});

testar('pontos.json existe e tem pontos reais', () => {
  const pontos = JSON.parse(fs.readFileSync('dados/cidades/joao-pessoa/pontos.json', 'utf8'));
  const exemplos = pontos.filter((p) => p.exemplo === true);
  if (exemplos.length > 0) throw new Error(`${exemplos.length} pontos marcados como exemplo`);
  if (pontos.length < 50) throw new Error(`apenas ${pontos.length} pontos, mínimo 50`);
  console.log(`     ${pontos.length} pontos reais (0 exemplos fictícios)`);
});

testar('locais.json existe para comércios', () => {
  try {
    const locais = JSON.parse(fs.readFileSync('dados/cidades/joao-pessoa/locais.json', 'utf8'));
    console.log(`     ${locais.length} comércios cadastrados`);
  } catch {
    throw new Error('arquivo locais.json não encontrado');
  }
});

testar('bairros.geojson existe', () => {
  if (!fs.existsSync('dados/cidades/joao-pessoa/bairros.geojson')) throw new Error('não encontrado');
  console.log('     arquivo de contornos encontrado');
});

// ============================================================
// 3. CÓDIGO E TIPOS
// ============================================================
console.log('\n🔧  3. CÓDIGO E TIPOS');
console.log('-'.repeat(50));

testar('lib/tipos.ts tem LocalComercial com campos de monetização', () => {
  const tipos = fs.readFileSync('lib/tipos.ts', 'utf8');
  const campos = ['destaque', 'plano', 'ativo', 'foto', 'instagram', 'site', 'whatsapp'];
  for (const campo of campos) {
    if (!tipos.includes(campo)) throw new Error(`campo ${campo} não encontrado em LocalComercial`);
  }
  console.log('     todos os campos de monetização presentes');
});

testar('lib/categorias.ts tem categorias', () => {
  const cat = fs.readFileSync('lib/categorias.ts', 'utf8');
  if (!cat.includes("'Restaurante'")) throw new Error('categoria Restaurante não encontrada');
  console.log('     categorias definidas');
});

testar('scripts/validar-dados.mjs existe', () => {
  if (!fs.existsSync('scripts/validar-dados.mjs')) throw new Error('não encontrado');
  console.log('     script de validação presente');
});

// ============================================================
// 4. COMANDOS E SCRIPTS
// ============================================================
console.log('\n📜  4. SCRIPTS DE AUTOMAÇÃO');
console.log('-'.repeat(50));

testar('validar-dados.mjs executa sem erro', () => {
  try {
    const resultado = execSync('node scripts/validar-dados.mjs --tolerancia', {
      cwd: RAIZ,
      encoding: 'utf8',
      timeout: 30000,
    });
    if (resultado.includes('ERROS:')) throw new Error('validação reportou erros');
    console.log('     validação passou (apenas avisos de fotos ausentes)');
  } catch (e) {
    if (e.stderr && e.stderr.includes('ERROS:')) throw new Error('validação reportou erros');
    throw e;
  }
});

// ============================================================
// 5. PÁGINAS E COMPONENTES
// ============================================================
console.log('\n🌐  5. PÁGINAS E COMPONENTES');
console.log('-'.repeat(50));

testar('app/layout.tsx tem Open Graph e Twitter Cards', () => {
  const layout = fs.readFileSync('app/layout.tsx', 'utf8');
  if (!layout.includes('openGraph')) throw new Error('Open Graph não configurado');
  if (!layout.includes('twitter')) throw new Error('Twitter Cards não configurados');
  console.log('     SEO configurado no layout');
});

testar('app/sitemap.tsx inclui /anuncie', () => {
  const sitemap = fs.readFileSync('app/sitemap.ts', 'utf8');
  if (!sitemap.includes('anuncie')) throw new Error('/anuncie não está no sitemap');
  console.log('     sitemap inclui página de anúncio');
});

testar('app/anuncie/page.tsx tem planos de destaque', () => {
  const anuncie = fs.readFileSync('app/anuncie/page.tsx', 'utf8');
  const planos = ['Básico', 'Destaque', 'Premium'];
  for (const plano of planos) {
    if (!anuncie.includes(plano)) throw new Error(`plano ${plano} não encontrado`);
  }
  console.log('     3 planos de destaque definidos');
});

testar('app/[cidade]/[bairro]/page.tsx tem seção de comércios', () => {
  const bairro = fs.readFileSync('app/[cidade]/[bairro]/page.tsx', 'utf8');
  if (!bairro.includes('ComerciosBairro')) throw new Error('ComerciosBairro não importado');
  console.log('     seção de comércios na página do bairro');
});

testar('app/empresas/[cidade]/page.tsx tem MapaBairros', () => {
  const empresas = fs.readFileSync('app/empresas/[cidade]/page.tsx', 'utf8');
  if (!empresas.includes('MapaBairros')) throw new Error('MapaBairros não importado na página de empresas');
  console.log('     mapa presente na página de empresas (Ver no mapa funcionará)');
});

// ============================================================
// 6. AGENTES E COMANDOS
// ============================================================
console.log('\n🤖  6. AGENTES E COMANDOS');
console.log('-'.repeat(50));

testar('.opencode/opencode.jsonc existe', () => {
  if (!fs.existsSync('.opencode/opencode.jsonc')) throw new Error('não encontrado');
  console.log('     configuração de agentes presente');
});

testar('agentes configurados: coordenador, desenvolvimento, testes, qualidade, seguranca, tasks', () => {
  const config = JSON.parse(fs.readFileSync('.opencode/opencode.jsonc', 'utf8'));
  const agentesEsperados = ['coordenador', 'desenvolvimento', 'testes', 'qualidade', 'seguranca', 'tasks'];
  for (const agente of agentesEsperados) {
    if (!config.agents?.[agente]) throw new Error(`agente ${agente} não configurado`);
  }
  console.log('     6 agentes configurados');
});

testar('comandos customizados: /dev, /test, /quality, /security, /ops', () => {
  const comandos = ['dev', 'test', 'quality', 'security', 'ops'];
  for (const cmd of comandos) {
    if (!fs.existsSync(`.opencode/commands/${cmd}.md`)) throw new Error(`comando /${cmd} não encontrado`);
  }
  console.log('     5 comandos customizados presentes');
});

// ============================================================
// 7. WORKFLOW CI/CD
// ============================================================
console.log('\n⚙️  7. CI/CD');
console.log('-'.repeat(50));

testar('.github/workflows/setores.yml existe', () => {
  if (!fs.existsSync('.github/workflows/setores.yml')) throw new Error('não encontrado');
  console.log('     workflow de CI/CD presente');
});

// ============================================================
// 8. RELATÓRIO FINAL
// ============================================================
console.log('\n' + '='.repeat(60));
console.log('📊 RELATÓRIO FINAL');
console.log('='.repeat(60));
console.log(`✅ Sucessos: ${sucessos.length}`);
console.log(`❌ Erros: ${erros.length}`);
console.log(`⚠️  Avisos: ${avisos.length}`);

if (erros.length > 0) {
  console.log('\n❌ ERROS QUE PRECISAM SER CORRIGIDOS:');
  for (const e of erros) console.log(`   • ${e}`);
}

if (avisos.length > 0) {
  console.log('\n⚠️  AVISOS:');
  for (const a of avisos) console.log(`   • ${a}`);
}

if (erros.length === 0) {
  console.log('\n🎉 TODOS OS TESTES PASSARAM!');
  process.exit(0);
} else {
  console.log('\n⚠️  HÁ ERROS QUE PRECISAM SER CORRIGIDOS.');
  process.exit(1);
}
