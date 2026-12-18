-- Prancheta: banco de dados das avaliações compartilhadas.
-- Como usar: no Supabase, abra SQL Editor → New query, cole este arquivo inteiro,
-- troque os e-mails na lista de editores (final do arquivo) e clique em Run.
-- Pode rodar de novo sem perder dados.

-- Cada linha guarda uma parte do espaço de trabalho: uma avaliação, o banco de questões, as imagens etc.
create table if not exists public.workspace_items (
  key text primary key,
  data jsonb not null,
  version integer not null default 1,
  updated_at timestamptz not null default now(),
  updated_by text
);

-- Quem pode ver e editar as avaliações.
create table if not exists public.editors (
  email text primary key
);

-- A cada gravação: versão +1, data e e-mail de quem alterou.
create or replace function public.workspace_items_stamp()
returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' then
    new.version := old.version + 1;
  else
    new.version := 1;
  end if;
  new.updated_at := now();
  new.updated_by := auth.jwt() ->> 'email';
  return new;
end $$;

drop trigger if exists workspace_items_stamp on public.workspace_items;
create trigger workspace_items_stamp before insert or update on public.workspace_items
  for each row execute function public.workspace_items_stamp();

-- Verdadeiro quando o e-mail de quem entrou está na lista de editores.
create or replace function public.is_editor()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.editors where lower(email) = lower(auth.jwt() ->> 'email'));
$$;

-- Segurança: sem login e fora da lista de editores, ninguém lê nem altera nada.
alter table public.workspace_items enable row level security;
alter table public.editors enable row level security;

drop policy if exists "editores leem" on public.workspace_items;
drop policy if exists "editores criam" on public.workspace_items;
drop policy if exists "editores alteram" on public.workspace_items;
drop policy if exists "editores apagam" on public.workspace_items;
create policy "editores leem" on public.workspace_items for select to authenticated using (public.is_editor());
create policy "editores criam" on public.workspace_items for insert to authenticated with check (public.is_editor());
create policy "editores alteram" on public.workspace_items for update to authenticated using (public.is_editor()) with check (public.is_editor());
create policy "editores apagam" on public.workspace_items for delete to authenticated using (public.is_editor());

-- Libera a tabela para o site (projetos novos do Supabase exigem esta permissão explícita).
revoke all on public.workspace_items from anon;
grant select, insert, update, delete on public.workspace_items to authenticated;
revoke all on public.editors from anon, authenticated;
grant execute on function public.is_editor() to authenticated;

-- Presença: quem está editando qual questão agora (aparece para os outros editores).
create table if not exists public.presence (
  email text primary key,
  doc_id text,
  item_id text,
  updated_at timestamptz not null default now()
);
create or replace function public.presence_stamp()
returns trigger language plpgsql as $$
begin
  new.email := lower(auth.jwt() ->> 'email');
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists presence_stamp on public.presence;
create trigger presence_stamp before insert or update on public.presence
  for each row execute function public.presence_stamp();
alter table public.presence enable row level security;
drop policy if exists "editores veem presenca" on public.presence;
drop policy if exists "editor marca a propria presenca" on public.presence;
drop policy if exists "editor atualiza a propria presenca" on public.presence;
create policy "editores veem presenca" on public.presence for select to authenticated using (public.is_editor());
create policy "editor marca a propria presenca" on public.presence for insert to authenticated with check (public.is_editor());
create policy "editor atualiza a propria presenca" on public.presence for update to authenticated
  using (lower(email) = lower(auth.jwt() ->> 'email')) with check (public.is_editor());
revoke all on public.presence from anon;
grant select, insert, update on public.presence to authenticated;

-- Histórico de versões das avaliações: guarda a versão anterior a cada alteração
-- (no máximo uma a cada 10 minutos por avaliação; versões com mais de 180 dias são apagadas).
create table if not exists public.workspace_history (
  id bigserial primary key,
  key text not null,
  version integer,
  data jsonb not null,
  updated_by text,
  updated_at timestamptz not null
);
create index if not exists workspace_history_key on public.workspace_history (key, updated_at desc);
create or replace function public.workspace_history_keep()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.key like 'doc:%' and not exists (
    select 1 from public.workspace_history h
    where h.key = old.key and h.updated_at > old.updated_at - interval '10 minutes'
  ) then
    insert into public.workspace_history (key, version, data, updated_by, updated_at)
    values (old.key, old.version, old.data, old.updated_by, old.updated_at);
    delete from public.workspace_history where key = old.key and updated_at < now() - interval '180 days';
  end if;
  return null;
end $$;
drop trigger if exists workspace_history_keep on public.workspace_items;
create trigger workspace_history_keep after update or delete on public.workspace_items
  for each row execute function public.workspace_history_keep();
alter table public.workspace_history enable row level security;
drop policy if exists "editores leem historico" on public.workspace_history;
create policy "editores leem historico" on public.workspace_history for select to authenticated using (public.is_editor());
revoke all on public.workspace_history from anon, authenticated;
grant select on public.workspace_history to authenticated;

-- Corretor de cartões (celular): turmas e notas, uma linha por turma e por prova.
-- Fica numa tabela separada para o editor de provas não mexer nela.
create table if not exists public.corretor_items (
  key text primary key,
  data jsonb not null,
  version integer not null default 1,
  updated_at timestamptz not null default now(),
  updated_by text
);
drop trigger if exists corretor_items_stamp on public.corretor_items;
create trigger corretor_items_stamp before insert or update on public.corretor_items
  for each row execute function public.workspace_items_stamp();
alter table public.corretor_items enable row level security;
drop policy if exists "editores leem notas" on public.corretor_items;
drop policy if exists "editores criam notas" on public.corretor_items;
drop policy if exists "editores alteram notas" on public.corretor_items;
drop policy if exists "editores apagam notas" on public.corretor_items;
create policy "editores leem notas" on public.corretor_items for select to authenticated using (public.is_editor());
create policy "editores criam notas" on public.corretor_items for insert to authenticated with check (public.is_editor());
create policy "editores alteram notas" on public.corretor_items for update to authenticated using (public.is_editor()) with check (public.is_editor());
create policy "editores apagam notas" on public.corretor_items for delete to authenticated using (public.is_editor());
revoke all on public.corretor_items from anon;
grant select, insert, update, delete on public.corretor_items to authenticated;

-- ▼▼▼ TROQUE PELOS E-MAILS DE VOCÊS (os mesmos usados para entrar no editor) ▼▼▼
insert into public.editors (email) values
  ('philiperd@gmail.com'),
  ('ojbarros@gmail.com')
on conflict do nothing;
