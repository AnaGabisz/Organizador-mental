-- Organizador · banco de dados
-- Cole tudo isto no Supabase > SQL Editor > New query e clique em Run (uma vez só).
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
