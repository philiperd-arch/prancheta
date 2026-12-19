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

-- Pedidos de questões a outros professores.
-- Cada pessoa convidada tem um link com uma chave longa (question_invites); cada pedido
-- (uma prova, uma ou mais disciplinas/cursos) fica em question_requests. Quem recebe o link
-- não tem conta: só lê os seus pedidos e envia as questões pelas funções invite_get e invite_submit,
-- que conferem a chave. As tabelas em si só são abertas para os editores.
create table if not exists public.question_invites (
  token text primary key check (length(token) >= 32),
  name text not null,
  email text not null,
  active boolean not null default true,
  created_by text,
  created_at timestamptz not null default now()
);
create unique index if not exists question_invites_email on public.question_invites (lower(email));
create table if not exists public.question_requests (
  id uuid primary key default gen_random_uuid(),
  invite_token text not null references public.question_invites (token) on delete cascade on update cascade,
  doc_id text not null,
  doc_title text not null default '',
  items jsonb not null default '[]',
  message text not null default '',
  due date,
  status text not null default 'open' check (status in ('open', 'submitted', 'imported', 'cancelled')),
  submission jsonb,
  submitted_at timestamptz,
  imported_at timestamptz,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists question_requests_doc on public.question_requests (doc_id);
create index if not exists question_requests_invite on public.question_requests (invite_token);
create or replace function public.question_requests_stamp()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then new.created_by := auth.jwt() ->> 'email'; end if;
  return new;
end $$;
drop trigger if exists question_requests_stamp on public.question_requests;
create trigger question_requests_stamp before insert or update on public.question_requests
  for each row execute function public.question_requests_stamp();
alter table public.question_invites enable row level security;
alter table public.question_requests enable row level security;
drop policy if exists "editores convites" on public.question_invites;
drop policy if exists "editores pedidos" on public.question_requests;
create policy "editores convites" on public.question_invites for all to authenticated using (public.is_editor()) with check (public.is_editor());
create policy "editores pedidos" on public.question_requests for all to authenticated using (public.is_editor()) with check (public.is_editor());
revoke all on public.question_invites, public.question_requests from anon;
grant select, insert, update, delete on public.question_invites, public.question_requests to authenticated;

-- Página do convidado: lê os pedidos da pessoa (sem os de outras pessoas e sem nada das provas).
create or replace function public.invite_get(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'name', i.name,
    'requests', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id, 'docTitle', r.doc_title, 'items', r.items, 'message', r.message, 'due', r.due,
        'status', r.status, 'submission', r.submission, 'submittedAt', r.submitted_at, 'createdAt', r.created_at,
        'requestedBy', r.created_by
      ) order by r.created_at)
      from public.question_requests r
      where r.invite_token = i.token and r.status <> 'cancelled'
        and (r.status <> 'imported' or r.imported_at > now() - interval '60 days')
    ), '[]'::jsonb))
  from public.question_invites i
  where i.token = p_token and i.active and length(p_token) >= 32;
$$;

-- Página do convidado: envia (ou reenvia, até o editor importar) as questões de um pedido.
create or replace function public.invite_submit(p_token text, p_request uuid, p_submission jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.question_requests;
begin
  if p_submission is null or jsonb_typeof(p_submission) <> 'object' then
    raise exception 'Envio vazio.';
  end if;
  if pg_column_size(p_submission) > 15000000 then
    raise exception 'O envio ficou grande demais. Use imagens menores.';
  end if;
  select q.* into r from public.question_requests q
    join public.question_invites i on i.token = q.invite_token
    where q.id = p_request and i.token = p_token and i.active and length(p_token) >= 32;
  if not found then raise exception 'Pedido não encontrado.'; end if;
  if r.status not in ('open', 'submitted') then
    raise exception 'Este pedido não aceita mais envios.';
  end if;
  update public.question_requests
    set submission = p_submission, status = 'submitted', submitted_at = now()
    where id = r.id;
  return jsonb_build_object('submittedAt', now());
end $$;
revoke all on function public.invite_get(text) from public;
revoke all on function public.invite_submit(text, uuid, jsonb) from public;
grant execute on function public.invite_get(text) to anon, authenticated;
grant execute on function public.invite_submit(text, uuid, jsonb) to anon, authenticated;

-- ▼▼▼ TROQUE PELOS E-MAILS DE VOCÊS (os mesmos usados para entrar no editor) ▼▼▼
insert into public.editors (email) values
  ('philiperd@gmail.com'),
  ('ojbarros@gmail.com')
on conflict do nothing;
