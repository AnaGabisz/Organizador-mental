-- Organizador · banco de dados
-- Cole tudo isto no Supabase > SQL Editor > New query e clique em Run.
-- Pode rodar de novo sempre que o app ganhar módulos novos: nada que já existe é apagado.
-- Cada pessoa só consegue ver e mexer nos próprios dados (Row Level Security).

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  nome text not null default '',
  tema int not null default 0,
  perfil_alimentar jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.events (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  data date not null,
  inicio real not null,
  duracao real not null default 1,
  titulo text not null default '',
  categoria text not null default 'pessoal',
  tipo_treino text,
  cor text,
  nota text,
  created_at timestamptz not null default now()
);

create table if not exists public.recipes (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nome text not null default '',
  tempo int not null default 30,
  rende int not null default 4,
  equip text not null default 'Fogão',
  carne boolean not null default false,
  alergenos text[] not null default '{}',
  ingredientes jsonb not null default '[]',
  passos jsonb not null default '[]',
  macros jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.meal_plan (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  data date not null,
  refeicao text not null,
  recipe_id text,
  texto text,
  created_at timestamptz not null default now()
);

create table if not exists public.shopping_items (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nome text not null,
  qtd text not null default '',
  secao text not null default 'Outros',
  feito boolean not null default false,
  origem text not null default 'manual',
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  titulo text not null default '',
  feito boolean not null default false,
  prioridade boolean not null default false,
  data date not null default current_date,
  created_at timestamptz not null default now()
);

-- Segurança: liga o RLS e deixa cada pessoa acessar só o que é dela
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.recipes enable row level security;
alter table public.meal_plan enable row level security;
alter table public.shopping_items enable row level security;
alter table public.tasks enable row level security;

drop policy if exists "perfil próprio" on public.profiles;
create policy "perfil próprio" on public.profiles for all
  using (id = auth.uid()) with check (id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array['events','recipes','meal_plan','shopping_items','tasks'] loop
    execute format('drop policy if exists "dados próprios" on public.%I', t);
    execute format('create policy "dados próprios" on public.%I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('create index if not exists %I on public.%I (user_id)', t || '_user_idx', t);
  end loop;
end $$;

-- ===================== v2: Treino, Estudos e trabalho, Finanças =====================
alter table public.profiles add column if not exists prefs jsonb not null default '{}';

create table if not exists public.workout_templates (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nome text not null default '',
  foco text not null default '',
  ordem int not null default 0,
  aquecimento text not null default '',
  exercicios jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create table if not exists public.workout_sessions (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  data date not null,
  template_id text,
  sets jsonb not null default '{}',
  concluido boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.activities (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  data date not null,
  tipo text not null,
  minutos int not null default 0,
  nota text,
  created_at timestamptz not null default now()
);

create table if not exists public.work_areas (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  tipo text not null,
  nome text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.work_items (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  tipo text not null,
  area_id text,
  titulo text not null default '',
  prazo date,
  feito boolean not null default false,
  prioridade boolean not null default false,
  nota text,
  created_at timestamptz not null default now()
);

create table if not exists public.accounts (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nome text not null,
  cor text not null default '#8A05BE',
  saldo_inicial double precision not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  data date not null,
  tipo text not null,
  valor double precision not null,
  descricao text not null default '',
  categoria text not null default 'Outros',
  conta_id text,
  cartao_id text,
  pago boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.budgets (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  categoria text not null,
  limite double precision not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.cards (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nome text not null,
  cor text not null default '#8A05BE',
  limite double precision not null default 0,
  fechamento int not null default 1,
  vencimento int not null default 10,
  created_at timestamptz not null default now()
);

create table if not exists public.goals (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nome text not null,
  meta double precision not null default 0,
  guardado double precision not null default 0,
  cor text not null default '#DCE5CF',
  created_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['workout_templates','workout_sessions','activities','work_areas','work_items','accounts','transactions','budgets','cards','goals'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "dados próprios" on public.%I', t);
    execute format('create policy "dados próprios" on public.%I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('create index if not exists %I on public.%I (user_id)', t || '_user_idx', t);
  end loop;
end $$;

-- ===================== v3: notificações =====================
create table if not exists public.push_subscriptions (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  aparelho text,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists "dados próprios" on public.push_subscriptions;
create policy "dados próprios" on public.push_subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- registro dos lembretes já enviados (só o servidor usa)
create table if not exists public.notifications_sent (
  user_id uuid not null references auth.users on delete cascade,
  ref text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, ref)
);
alter table public.notifications_sent enable row level security;
