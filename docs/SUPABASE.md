# Configurar o Supabase

1. No painel do projeto, abra **SQL Editor**. Cole e execute `supabase/migrations/001_inicial.sql`.
2. Faça o mesmo com `supabase/seed.sql` (cadastra os 64 bairros) e com
   `supabase/migrations/002_pontos.sql` (pontos turísticos).
3. Em **Authentication**, desative o cadastro público de novos usuários e crie o seu usuário
   (e-mail e senha) na lista de usuários.
4. No **SQL Editor**, torne-se administrador (troque o e-mail). O comando funciona mesmo que
   o usuário tenha sido criado antes das tabelas, e deve devolver uma linha:

       insert into public.perfis (id, papel)
       select id, 'admin' from auth.users where email = 'voce@exemplo.com'
       on conflict (id) do update set papel = 'admin'
       returning *;

   Para uma pessoa da prefeitura, use `papel = 'gestor'` e `cidade = 'joao-pessoa'`.
5. Na raiz do projeto, copie `.env.example` para `.env.local` e preencha com a **Project URL**
   e a **publishable key** (em Project Settings / API Keys, ou no botão Connect).
6. Rode `npm install` e `npm run dev`. Entre em http://localhost:3000/entrar.

`.env.local` não vai para o GitHub. **Nunca** use a chave secreta (`secret` / `service_role`).

## Como funciona

- O que for salvo no painel aparece por cima do `conteudo.json`.
- Edição feita por `gestor` recebe o selo "Conteúdo Oficial".
- Cada gravação fica no histórico, que o público não vê.
- Com o Supabase ligado, os pontos de exemplo do `pontos.json` deixam de aparecer.
