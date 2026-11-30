# Organizador

Seu organizador pessoal: agenda, alimentação e temas de cor, tudo num app só.
Funciona no navegador e instala no celular como app (PWA).

## O que já funciona (v1)

- **Login** com e-mail e senha. Cada pessoa tem a própria conta e só vê os próprios dados.
- **Início:** próximo compromisso, atalhos pros módulos e tarefas "Pra hoje".
- **Sua vibe:** 14 temas de cor (Matcha, Cherry Latte, Vibe Itália…). O tema escolhido pinta o app inteiro e fica salvo na conta.
- **Agenda:** semana, linha do tempo do dia, criar, editar e apagar compromissos com categoria, tipo de treino e cor livre do catálogo.
- **Alimentação:** perfil alimentar, receitas editáveis com porções ajustáveis, cardápio da semana, plano do dia de preparo (que vai pra agenda) e lista de mercado gerada do cardápio.
- **Treino:** divisão A/B/C/D editável, registro de carga e reps por série com a "última vez", atividades (pilates, yoga…) e evolução com calendário, meta semanal e exercícios que subiram ou estão parados. Treinos marcados na Agenda aparecem aqui.
- **Estudos e trabalho:** prazos e tarefas com status (hoje, amanhã, atrasado), matérias e projetos, e botão pra reservar tempo na agenda.
- **Finanças:** contas com saldo, transações (única, fixa ou parcelada), orçamento por categoria, faturas de cartão e caixinhas.
- **Retrospectiva:** o resumo do mês de todos os módulos.
- **Notificações:** lembretes antes de compromissos, treinos e refeições, mesmo com o app fechado (antecedência e categorias configuráveis).
- Responsivo: celular, tablet e notebook (menu lateral em telas maiores).
- Tudo salva sozinho.

> **Atualizando de uma versão anterior?** Rode o `supabase/schema.sql` de novo no SQL Editor. Ele só cria o que falta e não apaga nada.

## Como colocar no ar (uma vez)

### 1. Supabase (login e banco de dados, grátis)
1. Crie uma conta em https://supabase.com e clique em **New project**.
2. Quando o projeto terminar de criar, abra **SQL Editor › New query**, cole o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. Em **Project Settings › API**, copie a **Project URL** e a chave **anon public**.
4. (Opcional) Em **Authentication › Sign In / Providers › Email**, desligue "Confirm email" se não quiser que as pessoas precisem confirmar o e-mail.

### 2. Vercel (publicar o site, grátis)
1. Entre em https://vercel.com com a sua conta do GitHub e clique em **Add New › Project**.
2. Escolha este repositório.
3. Em **Environment Variables**, adicione:
   - `VITE_SUPABASE_URL` = a Project URL
   - `VITE_SUPABASE_ANON_KEY` = a chave anon public
4. Clique em **Deploy**. Pronto: você recebe um link tipo `organizador.vercel.app`.
5. Em **Supabase › Authentication › URL Configuration**, coloque esse link em **Site URL**.

### 3. Instalar no celular
- **iPhone:** abra o link no Safari › botão Compartilhar › **Adicionar à Tela de Início**.
- **Android:** abra no Chrome › menu ⋮ › **Instalar app**.

Pra compartilhar com amigas é só mandar o link: cada uma cria a própria conta.

### 4. Notificações (opcional, uma vez)
1. Rode o `supabase/schema.sql` de novo (cria as tabelas de notificação).
2. **Edge Functions › Deploy a new function › Via Editor**, nome `lembretes`. Cole o conteúdo de `supabase/functions/lembretes/index.ts` e clique em **Deploy**.
3. Nos detalhes da função, desligue **Verify JWT / Enforce JWT verification** (a função se protege com o `CRON_SECRET`).
4. **Edge Functions › Secrets**: crie `VAPID_PRIVATE_JWK` e `CRON_SECRET` (valores no arquivo de segredos que não vai pro GitHub).
5. No **SQL Editor**, rode `supabase/notificacoes.sql` trocando `COLE_O_CRON_SECRET_AQUI` pelo seu `CRON_SECRET`.
6. No app: **Notificações › Ativar notificações › Enviar teste**. No iPhone, só funciona com o app instalado na Tela de Início (iOS 16.4+).

## Rodar no computador

```bash
npm install
cp .env.example .env.local   # e preencha as duas chaves
npm run dev
```

Sem as chaves, o app abre em **modo demonstração**: funciona igual, mas os dados ficam só naquele navegador.

## Estrutura

- `src/lib/themes.ts` — as 14 paletas e o catálogo de cores livres
- `src/lib/db.ts` e `src/lib/store.ts` — dados (Supabase ou modo demonstração) e salvamento automático
- `src/pages/` — telas (Início, Temas, Agenda, Alimentação)
- `supabase/schema.sql` — tabelas e regras de segurança

## Próximos passos

- Sincronizar com o Google Agenda
- Salvar a retrospectiva como imagem
