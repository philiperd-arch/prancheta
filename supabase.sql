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
-- Situação do convite: enviado (o editor abriu o e-mail ou copiou o link), acessado, em elaboração, validade.
alter table public.question_invites add column if not exists sent_at timestamptz;
alter table public.question_invites add column if not exists first_access_at timestamptz;
alter table public.question_invites add column if not exists last_access_at timestamptz;
alter table public.question_invites add column if not exists editing_at timestamptz;
alter table public.question_invites add column if not exists expires_at date;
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
-- Revisão por questão (aprovada, rejeitada, correção pedida, corrigida, importada) e versões anteriores do envio.
alter table public.question_requests add column if not exists review jsonb not null default '{}';
alter table public.question_requests add column if not exists history jsonb not null default '[]';
-- Situações: open (aguardando), submitted (recebido, falta revisar), reviewed (em revisão),
-- correction (correção pedida), imported (finalizado), cancelled.
alter table public.question_requests drop constraint if exists question_requests_status_check;
alter table public.question_requests add constraint question_requests_status_check
  check (status in ('open', 'submitted', 'reviewed', 'correction', 'imported', 'cancelled'));
-- Contagens para o painel do simulado: questões prontas no portal (ainda não enviadas) e recebidas, por linha do pedido.
alter table public.question_requests add column if not exists progress jsonb not null default '{}';
alter table public.question_requests add column if not exists received jsonb not null default '{}';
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

-- Página do convidado: lê os pedidos da pessoa (sem os de outras pessoas e sem nada das provas)
-- e registra o acesso. Link revogado: nada; link vencido: só o aviso de validade.
drop function if exists public.invite_get(text);
create or replace function public.invite_get(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare i public.question_invites;
begin
  select * into i from public.question_invites where token = p_token and active and length(p_token) >= 32;
  if not found then return null; end if;
  if i.expires_at is not null and i.expires_at < current_date then
    return jsonb_build_object('expired', true, 'expiresAt', i.expires_at, 'name', i.name);
  end if;
  update public.question_invites
    set first_access_at = coalesce(first_access_at, now()), last_access_at = now()
    where token = i.token;
  return jsonb_build_object(
    'name', i.name,
    'expiresAt', i.expires_at,
    'parts', 2,-- aceita o envio de uma parte (invite_submit_parts): 2 = até de uma turma incompleta
    'requests', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id, 'docTitle', r.doc_title, 'items', r.items, 'message', r.message, 'due', r.due,
        'status', r.status, 'submission', r.submission, 'submittedAt', r.submitted_at, 'createdAt', r.created_at,
        'review', r.review, 'requestedBy', r.created_by
      ) order by r.created_at)
      from public.question_requests r
      where r.invite_token = i.token and r.status <> 'cancelled'
        and (r.status <> 'imported' or r.updated_at > now() - interval '60 days')
    ), '[]'::jsonb));
end $$;

-- Página do convidado: a pessoa começou a escrever (situação "Em elaboração" para o editor).
create or replace function public.invite_touch(p_token text)
returns void language sql security definer set search_path = public as $$
  update public.question_invites set editing_at = coalesce(editing_at, now()), last_access_at = now()
  where token = p_token and active and length(p_token) >= 32
    and (expires_at is null or expires_at >= current_date);
$$;

-- Quantas questões vieram em cada linha do pedido: {"id da linha": n}.
create or replace function public.invite_counts(p_submission jsonb)
returns jsonb language sql immutable as $$
  select coalesce(jsonb_object_agg(it->>'itemId', jsonb_array_length(coalesce(it->'questions', '[]'::jsonb))), '{}'::jsonb)
  from jsonb_array_elements(case when jsonb_typeof(p_submission->'items') = 'array' then p_submission->'items' else '[]'::jsonb end) it
  where it->>'itemId' is not null;
$$;
-- Página do convidado: quantas questões já estão prontas em cada linha ({"id do pedido": {"id da linha": n}}).
-- Só vale para pedidos em aberto da própria pessoa; o editor vê "Em elaboração" e as elaboradas no painel.
create or replace function public.invite_progress(p_token text, p_progress jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare e record; clean jsonb;
begin
  if p_progress is null or jsonb_typeof(p_progress) <> 'object' or pg_column_size(p_progress) > 20000 then return; end if;
  if not exists (select 1 from public.question_invites where token = p_token and active and length(p_token) >= 32
                 and (expires_at is null or expires_at >= current_date)) then return; end if;
  update public.question_invites set editing_at = coalesce(editing_at, now()), last_access_at = now() where token = p_token;
  for e in select key, value from jsonb_each(p_progress) loop
    if jsonb_typeof(e.value) <> 'object' or e.key !~ '^[0-9a-f-]{36}$' then continue; end if;
    select coalesce(jsonb_object_agg(k.key, least(greatest((k.value#>>'{}')::numeric, 0), 50)::int), '{}'::jsonb) into clean
      from jsonb_each(e.value) k where jsonb_typeof(k.value) = 'number';
    update public.question_requests set progress = clean
      where id = e.key::uuid and invite_token = p_token and status = 'open';
  end loop;
end $$;

-- Página do convidado: envia as questões de um pedido. Depois do envio, tudo fica travado; quando o
-- editor pede correção de alguma questão, só ela pode mudar (as outras precisam chegar iguais).
create or replace function public.invite_submit(p_token text, p_request uuid, p_submission jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r public.question_requests;
  it jsonb; q jsonb; qi bigint; k text;
  fixing text[];
  n_old integer; n_new integer;
begin
  if p_submission is null or jsonb_typeof(p_submission) <> 'object' or jsonb_typeof(p_submission->'items') <> 'array' then
    raise exception 'Envio vazio.';
  end if;
  if pg_column_size(p_submission) > 15000000 then
    raise exception 'O envio ficou grande demais. Use imagens menores.';
  end if;
  select q2.* into r from public.question_requests q2
    join public.question_invites i on i.token = q2.invite_token
    where q2.id = p_request and i.token = p_token and i.active and length(p_token) >= 32
    for update of q2;
  if not found then raise exception 'Pedido não encontrado.'; end if;
  if exists (select 1 from public.question_invites where token = p_token and expires_at < current_date) then
    raise exception 'Este link venceu. Peça ao professor para prorrogar a validade.';
  end if;

  if r.status = 'open' then
    update public.question_requests
      set submission = p_submission, status = 'submitted', submitted_at = now(), review = '{}'::jsonb,
          received = public.invite_counts(p_submission)
      where id = r.id;
  elsif r.status = 'correction' then
    select coalesce(array_agg(key), '{}') into fixing from jsonb_each(r.review) where value->>'status' = 'correction';
    for it in select value from jsonb_array_elements(coalesce(r.submission->'items', '[]'::jsonb)) loop
      for q, qi in select value, ordinality from jsonb_array_elements(coalesce(it->'questions', '[]'::jsonb)) with ordinality loop
        k := coalesce(q->>'id', (it->>'itemId') || ':' || (qi - 1));
        if not (k = any(fixing)) and not (p_submission @> jsonb_build_object('items',
            jsonb_build_array(jsonb_build_object('itemId', it->>'itemId', 'questions', jsonb_build_array(q))))) then
          raise exception 'Só as questões devolvidas para correção podem ser alteradas.';
        end if;
      end loop;
    end loop;
    select count(*) into n_old from jsonb_path_query(r.submission, '$.items[*].questions[*]');
    select count(*) into n_new from jsonb_path_query(p_submission, '$.items[*].questions[*]');
    if n_old <> n_new then raise exception 'Na correção, o número de questões não pode mudar.'; end if;
    update public.question_requests
      set history = history || jsonb_build_array(jsonb_build_object('at', r.submitted_at, 'submission', r.submission)),
          submission = p_submission, status = 'submitted', submitted_at = now(),
          received = public.invite_counts(p_submission),
          review = coalesce((select jsonb_object_agg(key, case when value->>'status' = 'correction'
                     then value || '{"status":"resubmitted"}'::jsonb else value end) from jsonb_each(r.review)), '{}'::jsonb)
      where id = r.id;
  elsif r.status in ('submitted', 'reviewed') then
    raise exception 'Estas questões já foram enviadas e estão em revisão.';
  else
    raise exception 'Este pedido não aceita mais envios.';
  end if;
  return jsonb_build_object('submittedAt', now());
end $$;
-- Página do convidado: envia de uma vez os pedidos de várias provas ({"id do pedido": envio, ...}).
-- Tudo numa transação só: se um falhar, nenhum é gravado.
create or replace function public.invite_submit_many(p_token text, p_all jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare e record; n integer := 0;
begin
  if p_all is null or jsonb_typeof(p_all) <> 'object' then raise exception 'Envio vazio.'; end if;
  if pg_column_size(p_all) > 30000000 then raise exception 'O envio ficou grande demais. Use imagens menores.'; end if;
  for e in select key, value from jsonb_each(p_all) loop
    perform public.invite_submit(p_token, e.key::uuid, e.value);
    n := n + 1;
  end loop;
  return jsonb_build_object('submittedAt', now(), 'count', n);
end $$;
-- Página do convidado: envia só uma parte (a prova regular, por exemplo) e deixa o resto do pedido em aberto.
-- p_all: {"id do pedido": envio}, com as linhas (itemId) que vão agora. Quando faltam linhas, as enviadas viram
-- um pedido à parte, já entregue, e as outras continuam no pedido de antes, com o mesmo rascunho.
-- Linha com menos questões do que o pedido (2 de 3): divide. As 2 vão, e a linha continua aberta pedindo 1.
create or replace function public.invite_submit_parts(p_token text, p_all jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare e record; r public.question_requests; sent jsonb; kept jsonb; ids text[]; part uuid; got jsonb; n integer := 0;
begin
  if p_all is null or jsonb_typeof(p_all) <> 'object' then raise exception 'Envio vazio.'; end if;
  if pg_column_size(p_all) > 30000000 then raise exception 'O envio ficou grande demais. Use imagens menores.'; end if;
  for e in select key, value from jsonb_each(p_all) loop
    if jsonb_typeof(e.value->'items') is distinct from 'array' then raise exception 'Envio vazio.'; end if;
    select q.* into r from public.question_requests q
      where q.id = e.key::uuid and q.invite_token = p_token and length(p_token) >= 32 for update;
    if not found then raise exception 'Pedido não encontrado.'; end if;
    if r.status <> 'open' then raise exception 'Estas questões já foram enviadas.'; end if;
    select coalesce(array_agg(x->>'itemId'), '{}') into ids from jsonb_array_elements(e.value->'items') x;
    got := public.invite_counts(e.value);
    -- c: quantas a linha pede; g: quantas vão agora; l: quantas repõem as que faltavam (vão primeiro).
    with t as (
      select x, o, coalesce(x->>'id' = any(ids), false) as going,
             case when jsonb_typeof(x->'count') = 'number' then (x->>'count')::numeric::int else 1 end as c,
             coalesce((got->>(x->>'id'))::int, 0) as g,
             case when jsonb_typeof(x->'replaces') = 'number' then (x->>'replaces')::numeric::int end as l
        from jsonb_array_elements(r.items) with ordinality a(x, o)
    )
    select coalesce(jsonb_agg(case when g > 0 and g < c then x || jsonb_build_object('count', g)
               || case when l is null then '{}'::jsonb else jsonb_build_object('replaces', least(l, g)) end else x end order by o) filter (where going), '[]'::jsonb),
           coalesce(jsonb_agg(case when going then x || jsonb_build_object('count', c - g)
               || case when l is null then '{}'::jsonb else jsonb_build_object('replaces', greatest(l - g, 0)) end else x end order by o) filter (where not going or (g > 0 and g < c)), '[]'::jsonb)
      into sent, kept from t;
    if jsonb_array_length(sent) = 0 or jsonb_array_length(sent) <> jsonb_array_length(e.value->'items') then
      raise exception 'O pedido mudou. Abra o link de novo e confira.';
    end if;
    part := r.id;
    if jsonb_array_length(kept) > 0 then
      insert into public.question_requests (invite_token, doc_id, doc_title, items, message, due, created_at)
        values (r.invite_token, r.doc_id, r.doc_title, sent, r.message, r.due, r.created_at) returning id into part;
      update public.question_requests set created_by = r.created_by where id = part;-- o gatilho põe quem está na conta
      update public.question_requests set items = kept, progress = r.progress - ids where id = r.id;
    end if;
    perform public.invite_submit(p_token, part, e.value);
    n := n + 1;
  end loop;
  return jsonb_build_object('submittedAt', now(), 'count', n);
end $$;
-- Rascunho da pessoa, para continuar em outro aparelho com o mesmo link (celular e computador).
-- As imagens ficam à parte: cada uma sobe uma vez só. Ninguém lê estas tabelas direto, nem os editores.
create table if not exists public.invite_drafts (
  token text primary key references public.question_invites (token) on delete cascade on update cascade,
  rev bigint not null default 0,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
create table if not exists public.invite_draft_pics (
  token text not null references public.question_invites (token) on delete cascade on update cascade,
  ref text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  primary key (token, ref)
);
alter table public.invite_drafts enable row level security;
alter table public.invite_draft_pics enable row level security;
revoke all on public.invite_drafts, public.invite_draft_pics from anon, authenticated;
create or replace function public.invite__valid(p_token text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.question_invites where token = p_token and active and length(p_token) >= 32
                 and (expires_at is null or expires_at >= current_date));
$$;
-- p_rev: a versão que o aparelho já tem; se for a mesma, volta só o número.
create or replace function public.invite_draft_get(p_token text, p_rev bigint default 0)
returns jsonb language plpgsql security definer set search_path = public as $$
declare d public.invite_drafts;
begin
  if not public.invite__valid(p_token) then return null; end if;
  select * into d from public.invite_drafts where token = p_token;
  if not found then return jsonb_build_object('rev', 0); end if;
  if d.rev = p_rev then return jsonb_build_object('rev', d.rev); end if;
  return jsonb_build_object('rev', d.rev, 'data', d.data);
end $$;
-- Só grava por cima da versão que o aparelho conhece; senão avisa, para ele juntar as mudanças antes.
-- missing: imagens do rascunho que ainda não subiram.
create or replace function public.invite_draft_save(p_token text, p_rev bigint, p_data jsonb, p_refs jsonb default '[]')
returns jsonb language plpgsql security definer set search_path = public as $$
declare cur bigint; refs jsonb := case when jsonb_typeof(p_refs) = 'array' then p_refs else '[]'::jsonb end;
begin
  if not public.invite__valid(p_token) then raise exception 'Este link não é válido ou venceu.'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' then raise exception 'Rascunho vazio.'; end if;
  if pg_column_size(p_data) > 3000000 then raise exception 'O rascunho ficou grande demais.'; end if;
  perform 1 from public.question_invites where token = p_token for update;
  select rev into cur from public.invite_drafts where token = p_token;
  if coalesce(cur, 0) <> coalesce(p_rev, 0) then return jsonb_build_object('conflict', true, 'rev', coalesce(cur, 0)); end if;
  insert into public.invite_drafts (token, rev, data) values (p_token, 1, p_data)
    on conflict (token) do update set rev = public.invite_drafts.rev + 1, data = excluded.data, updated_at = now()
    returning rev into cur;
  delete from public.invite_draft_pics where token = p_token and not (refs ? ref) and created_at < now() - interval '1 day';
  return jsonb_build_object('rev', cur, 'missing', coalesce((select jsonb_agg(x) from jsonb_array_elements_text(refs) x
    where not exists (select 1 from public.invite_draft_pics where token = p_token and ref = x)), '[]'::jsonb));
end $$;
create or replace function public.invite_draft_pic_save(p_token text, p_ref text, p_pic jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.invite__valid(p_token) then raise exception 'Este link não é válido ou venceu.'; end if;
  if p_ref is null or length(p_ref) > 80 or coalesce(p_pic->>'url', '') not like 'data:image/%' or pg_column_size(p_pic) > 4000000 then
    raise exception 'Imagem inválida ou grande demais.';
  end if;
  if (select count(*) from public.invite_draft_pics where token = p_token) >= 150 then raise exception 'O rascunho tem imagens demais.'; end if;
  insert into public.invite_draft_pics (token, ref, data) values (p_token, p_ref, p_pic) on conflict (token, ref) do nothing;
end $$;
create or replace function public.invite_draft_pics_get(p_token text, p_refs jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.invite__valid(p_token) then return null; end if;
  return coalesce((select jsonb_object_agg(ref, data) from public.invite_draft_pics where token = p_token and p_refs ? ref), '{}'::jsonb);
end $$;
revoke all on function public.invite__valid(text) from public, anon, authenticated;
revoke all on function public.invite_draft_get(text, bigint) from public;
revoke all on function public.invite_draft_save(text, bigint, jsonb, jsonb) from public;
revoke all on function public.invite_draft_pic_save(text, text, jsonb) from public;
revoke all on function public.invite_draft_pics_get(text, jsonb) from public;
grant execute on function public.invite_draft_get(text, bigint) to anon, authenticated;
grant execute on function public.invite_draft_save(text, bigint, jsonb, jsonb) to anon, authenticated;
grant execute on function public.invite_draft_pic_save(text, text, jsonb) to anon, authenticated;
grant execute on function public.invite_draft_pics_get(text, jsonb) to anon, authenticated;
revoke all on function public.invite_get(text) from public;
revoke all on function public.invite_touch(text) from public;
revoke all on function public.invite_progress(text, jsonb) from public;
revoke all on function public.invite_submit(text, uuid, jsonb) from public;
revoke all on function public.invite_submit_many(text, jsonb) from public;
revoke all on function public.invite_submit_parts(text, jsonb) from public;
grant execute on function public.invite_get(text) to anon, authenticated;
grant execute on function public.invite_touch(text) to anon, authenticated;
grant execute on function public.invite_progress(text, jsonb) to anon, authenticated;
grant execute on function public.invite_submit(text, uuid, jsonb) to anon, authenticated;
grant execute on function public.invite_submit_many(text, jsonb) to anon, authenticated;
grant execute on function public.invite_submit_parts(text, jsonb) to anon, authenticated;

-- ============================================================================================
-- Simulados com várias turmas: uma questão só, usada em várias avaliações, e a Matriz de Cobertura.
--   sim_simulados   o simulado                      sim_exams     cada avaliação (turma + regular ou recuperação)
--   sim_requests    a solicitação (disciplina de uma avaliação, professor, quantidade e prazo)
--   sim_questions   a questão, guardada uma vez só  sim_links     em quais solicitações ela é usada
--   sim_versions    versões da questão              sim_events    histórico
-- Cursos, turmas, disciplinas e professores continuam nos Cadastros do editor.
-- Ninguém lê nem grava nestas tabelas diretamente: só pelas funções abaixo, que conferem quem está pedindo e as
-- regras de vinculação. Professores (sem conta) usam as funções collab_…, com a chave do link pessoal;
-- organizadores (editores) usam as funções sim_….
-- ============================================================================================
create table if not exists public.sim_simulados (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  rev bigint not null default 1,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.sim_exams (
  id uuid primary key default gen_random_uuid(),
  simulado_id uuid not null references public.sim_simulados (id) on delete cascade,
  class_name text not null check (class_name <> ''),
  course text not null default '',
  year text not null default '',
  shift text not null check (shift in ('M', 'V', 'N', 'I')),
  modality text not null check (modality in ('regular', 'recovery')),
  status text not null default 'open' check (status in ('open', 'final')),
  doc_id text,
  snapshot jsonb,
  finalized_at timestamptz,
  finalized_by text,
  created_at timestamptz not null default now(),
  unique (simulado_id, class_name, modality)
);
create table if not exists public.sim_requests (
  id uuid primary key default gen_random_uuid(),
  simulado_id uuid not null references public.sim_simulados (id) on delete cascade,
  exam_id uuid not null references public.sim_exams (id) on delete cascade,
  discipline_id text not null check (discipline_id <> ''),
  discipline text not null,
  count integer not null default 1 check (count between 1 and 30),
  invite_token text references public.question_invites (token) on delete set null on update cascade,
  due date,
  points numeric,
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique (exam_id, discipline_id)
);
create table if not exists public.sim_questions (
  id uuid primary key default gen_random_uuid(),
  owner_token text references public.question_invites (token) on delete set null on update cascade,
  author text not null default '',
  discipline_id text not null check (discipline_id <> ''),
  discipline text not null default '',
  content jsonb not null default '{}',
  hash text,
  words text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'sent', 'changes', 'approved')),
  note text not null default '',
  origin_id uuid references public.sim_questions (id) on delete set null,
  root_id uuid,
  distinct_ok uuid[] not null default '{}',
  in_bank boolean not null default false,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by text
);
create index if not exists sim_questions_owner on public.sim_questions (owner_token);
create index if not exists sim_questions_hash on public.sim_questions (hash);
-- Questões de cada simulado e o número delas ali (Q-A, Q-B…).
create table if not exists public.sim_members (
  simulado_id uuid not null references public.sim_simulados (id) on delete cascade,
  question_id uuid not null references public.sim_questions (id) on delete cascade,
  seq integer not null,
  primary key (simulado_id, question_id),
  unique (simulado_id, seq)
);
create table if not exists public.sim_links (
  id uuid primary key default gen_random_uuid(),
  simulado_id uuid not null references public.sim_simulados (id) on delete cascade,
  question_id uuid not null references public.sim_questions (id) on delete cascade,
  request_id uuid not null references public.sim_requests (id) on delete cascade,
  exam_id uuid not null references public.sim_exams (id) on delete cascade,
  created_by text,
  created_at timestamptz not null default now(),
  unique (question_id, exam_id)
);
create index if not exists sim_links_request on public.sim_links (request_id);
create index if not exists sim_links_simulado on public.sim_links (simulado_id);
create table if not exists public.sim_versions (
  question_id uuid not null references public.sim_questions (id) on delete cascade,
  version integer not null,
  content jsonb not null,
  reason text not null default '',
  by_name text,
  at timestamptz not null default now(),
  primary key (question_id, version)
);
create table if not exists public.sim_events (
  id bigserial primary key,
  simulado_id uuid references public.sim_simulados (id) on delete cascade,
  question_id uuid,
  request_id uuid,
  kind text not null,
  note text not null default '',
  by_name text,
  at timestamptz not null default now()
);
create index if not exists sim_events_simulado on public.sim_events (simulado_id, id desc);

alter table public.sim_simulados enable row level security;
alter table public.sim_exams enable row level security;
alter table public.sim_requests enable row level security;
alter table public.sim_questions enable row level security;
alter table public.sim_members enable row level security;
alter table public.sim_links enable row level security;
alter table public.sim_versions enable row level security;
alter table public.sim_events enable row level security;
revoke all on public.sim_simulados, public.sim_exams, public.sim_requests, public.sim_questions, public.sim_members,
  public.sim_links, public.sim_versions, public.sim_events from anon, authenticated;

-- ---------- Regras ----------
-- Turno igual pede modalidade igual; turno diferente pede modalidade diferente (o mesmo de src/linking.js).
create or replace function public.sim__compat(s1 text, m1 text, s2 text, m2 text)
returns text language sql immutable as $$
  select case when (s1 = s2) = (m1 = m2) then null
    when s1 = s2 then 'A mesma questão não pode estar na prova regular e na recuperação do mesmo turno.'
    when m1 = 'regular' then 'A mesma questão não pode estar em provas regulares de turnos diferentes.'
    else 'A mesma questão não pode estar em recuperações de turnos diferentes.' end;
$$;
create or replace function public.sim__exam_name(e public.sim_exams)
returns text language sql immutable as $$
  select e.class_name || ' – ' || case when e.modality = 'recovery' then 'Recuperação' else 'Prova (Regular)' end;
$$;
-- Texto sem o que é só aparência: espaços, negrito, itálico, acentos, maiúsculas, marcadores e pontuação final.
create or replace function public.sim__norm(p text)
returns text language plpgsql immutable set search_path = public, pg_catalog as $$
declare t text := coalesce(p, '');
begin
  t := regexp_replace(t, '^\s*(quest[aã]o\s*\d{1,3}\s*[).:–—-]?|\d{1,3}\s*[).](?=\s))\s*', '', 'i');
  t := regexp_replace(t, '^[ \t]*[•*–-][ \t]+', '', 'gn');
  t := replace(t, '**', '');
  t := regexp_replace(t, '\^([^\^\s][^\^\n]{0,40}?)\^', '^\1', 'g');
  t := regexp_replace(t, '([⁰¹²³⁴⁵⁶⁷⁸⁹]+)', '^\1', 'g');
  t := normalize(t, NFKD);
  t := regexp_replace(t, '[\u0300-\u036f]', '', 'g');
  t := translate(t, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ“”‘’–—−', 'abcdefghijklmnopqrstuvwxyz""''''---');
  t := regexp_replace(t, '[\s_~$`{}>|•\u200b-\u200d\u2060\ufeff\u00ad]', '', 'g');
  return regexp_replace(t, '[.;:,]+$', '');
end $$;
-- Troca cada ![imagem] pela assinatura do arquivo: mudar só o nome da imagem não muda a questão.
create or replace function public.sim__images(p text, c jsonb)
returns text language plpgsql immutable as $$
declare t text := coalesce(p, ''); e record;
begin
  if jsonb_typeof(c->'images') = 'object' then
    for e in select key, value from jsonb_each(c->'images') loop
      t := replace(t, '![' || e.key || ']', '#' || md5(coalesce(e.value->>'url', '')) || '#');
    end loop;
  end if;
  return t;
end $$;
-- Assinatura do conteúdo: enunciado, imagens e alternativas em ordem alfabética (embaralhar não cria outra questão).
create or replace function public.sim__hash(c jsonb)
returns text language plpgsql immutable as $$
declare st text; opts text;
begin
  st := public.sim__norm(public.sim__images(c->>'statement', c));
  if st = '' then return null; end if;
  select string_agg(o, '|' order by o collate "C") into opts from (
    select public.sim__norm(public.sim__images(x->>'text', c)) o
    from jsonb_array_elements(case when jsonb_typeof(c->'options') = 'array' then c->'options' else '[]'::jsonb end) x) s;
  return md5(st || '||' || coalesce(opts, ''));
end $$;
-- Palavras da questão, para apontar questões parecidas (só um aviso: quem decide é o organizador).
create or replace function public.sim__words(c jsonb)
returns text[] language sql immutable as $$
  select coalesce(array_agg(distinct w), '{}') from (
    select regexp_split_to_table(translate(regexp_replace(normalize(coalesce(c->>'statement', '') || ' ' || coalesce((
      select string_agg(x->>'text', ' ') from jsonb_array_elements(case when jsonb_typeof(c->'options') = 'array' then c->'options' else '[]'::jsonb end) x), ''), NFKD),
      '[\u0300-\u036f]', '', 'g'), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), '[^a-z0-9]+') w) s where w <> '';
$$;
create or replace function public.sim__alike(a text[], b text[])
returns numeric language sql immutable as $$
  select case when cardinality(a) = 0 or cardinality(b) = 0 then 0 else
    (select count(*) from unnest(a) x where x = any(b))::numeric
    / (select count(*) from (select unnest(a) union select unnest(b)) u) end;
$$;
-- Confere o formato do conteúdo antes de gravar.
create or replace function public.sim__check_content(c jsonb)
returns void language plpgsql immutable as $$
begin
  if c is null or jsonb_typeof(c) <> 'object' then raise exception 'Questão vazia.'; end if;
  if pg_column_size(c) > 12000000 then raise exception 'A questão ficou grande demais. Use imagens menores.'; end if;
  if coalesce(c->>'type', '') not in ('multiple_choice', 'essay', 'true_false', 'matching') then raise exception 'Tipo de questão desconhecido.'; end if;
  if jsonb_typeof(c->'statement') is distinct from 'string' or jsonb_typeof(c->'options') is distinct from 'array' or jsonb_array_length(c->'options') > 8 then
    raise exception 'Questão em formato inválido.'; end if;
  if c ? 'images' and jsonb_typeof(c->'images') <> 'object' then raise exception 'Questão em formato inválido.'; end if;
  if exists (select 1 from jsonb_each(coalesce(c->'images', '{}'::jsonb)) i
             where left(coalesce(i.value->>'url', ''), 40) !~ '^data:image/(png|jpeg|webp|svg\+xml);base64,') then
    raise exception 'Use imagens PNG, JPEG ou WebP.'; end if;
end $$;
-- O que falta para enviar ou aprovar.
create or replace function public.sim__incomplete(c jsonb)
returns text language plpgsql immutable as $$
declare n integer; ok integer; empty integer;
begin
  if btrim(coalesce(c->>'statement', '')) = '' then return 'Falta o enunciado.'; end if;
  if c->>'type' = 'essay' then return null; end if;
  select count(*), count(*) filter (where o->>'correct' = 'true'), count(*) filter (where btrim(coalesce(o->>'text', '')) = '')
    into n, ok, empty from jsonb_array_elements(c->'options') o;
  if n < 2 then return 'Faltam as alternativas.'; end if;
  if empty > 0 then return 'Há alternativa vazia.'; end if;
  if ok <> 1 then return 'Falta escolher o gabarito.'; end if;
  return null;
end $$;

-- ---------- Partes internas (ninguém chama de fora) ----------
create or replace function public.sim__editor()
returns text language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_editor() then raise exception 'Só os organizadores podem fazer isso.' using errcode = '42501'; end if;
  return lower(auth.jwt() ->> 'email');
end $$;
create or replace function public.sim__invite(p_token text)
returns public.question_invites language plpgsql stable security definer set search_path = public as $$
declare i public.question_invites;
begin
  select * into i from public.question_invites where token = p_token and active and length(p_token) >= 32;
  if not found then raise exception 'Este link não é válido ou foi desativado.'; end if;
  if i.expires_at is not null and i.expires_at < current_date then raise exception 'Este link venceu. Peça ao organizador para prorrogar a validade.'; end if;
  return i;
end $$;
-- Tranca os simulados envolvidos, sempre na mesma ordem: duas pessoas não gravam vínculos ao mesmo tempo.
create or replace function public.sim__lock(p_question uuid, p_simulado uuid default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform 1 from public.sim_simulados s
    where s.id = p_simulado or s.id in (select simulado_id from public.sim_members where question_id = p_question)
    order by s.id for update;
end $$;
create or replace function public.sim__log(p_simulado uuid, p_question uuid, p_request uuid, p_kind text, p_by text, p_note text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_simulado is not null then
    update public.sim_simulados set rev = rev + 1, updated_at = now() where id = p_simulado;
    insert into public.sim_events (simulado_id, question_id, request_id, kind, by_name, note) values (p_simulado, p_question, p_request, p_kind, p_by, coalesce(p_note, ''));
  else
    update public.sim_simulados set rev = rev + 1, updated_at = now() where id in (select simulado_id from public.sim_members where question_id = p_question);
    if p_kind <> 'save' then
      insert into public.sim_events (simulado_id, question_id, request_id, kind, by_name, note)
        select simulado_id, p_question, p_request, p_kind, p_by, coalesce(p_note, '') from public.sim_members where question_id = p_question;
    end if;
  end if;
end $$;
create or replace function public.sim__member(p_simulado uuid, p_question uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.sim_members (simulado_id, question_id, seq)
    select p_simulado, p_question, coalesce(max(seq), 0) + 1 from public.sim_members where simulado_id = p_simulado
    on conflict (simulado_id, question_id) do nothing;
end $$;
create or replace function public.sim__keep(p_question uuid, p_reason text, p_by text)
returns void language sql security definer set search_path = public as $$
  insert into public.sim_versions (question_id, version, content, reason, by_name)
    select id, version, content, p_reason, p_by from public.sim_questions where id = p_question
    on conflict (question_id, version) do nothing;
$$;
-- Primeiro conflito dos vínculos da questão (ela mesma ou cópias com o mesmo conteúdo), ou nulo.
create or replace function public.sim__conflict(p_question uuid)
returns text language sql stable security definer set search_path = public as $$
  select why from (
    select case when a.exam_id = b.exam_id then 'A mesma questão ocupa duas vagas em ' || public.sim__exam_name(ea) || '.'
      else public.sim__compat(ea.shift, ea.modality, eb.shift, eb.modality) || ' Já usada em ' || public.sim__exam_name(eb) || '.' end why
    from public.sim_links a
    join public.sim_questions q on q.id = a.question_id
    join public.sim_links b on b.simulado_id = a.simulado_id and b.id <> a.id
    join public.sim_questions q2 on q2.id = b.question_id and (q2.id = q.id or q2.hash = q.hash)
    join public.sim_exams ea on ea.id = a.exam_id
    join public.sim_exams eb on eb.id = b.exam_id
    where a.question_id = p_question) x where why is not null limit 1;
$$;
-- Pares de questões diferentes, mas parecidas, em avaliações que não poderiam repetir a questão.
-- Cópia de outra questão: basta 60% das palavras em comum; as demais, 80%.
create or replace function public.sim__doubts(p_simulado uuid, p_question uuid default null)
returns table (a uuid, b uuid, score numeric) language sql stable security definer set search_path = public as $$
  select distinct on (q1.id, q2.id) q1.id, q2.id, round(s.score, 2)
  from public.sim_links l1
  join public.sim_links l2 on l2.simulado_id = l1.simulado_id and l2.question_id <> l1.question_id
  join public.sim_questions q1 on q1.id = l1.question_id
  join public.sim_questions q2 on q2.id = l2.question_id and q2.discipline_id = q1.discipline_id and q2.hash is distinct from q1.hash
  join public.sim_exams e1 on e1.id = l1.exam_id
  join public.sim_exams e2 on e2.id = l2.exam_id
  cross join lateral (select public.sim__alike(q1.words, q2.words) score) s
  where l1.simulado_id = p_simulado and (q1.id = p_question or (p_question is null and q1.id < q2.id))
    and (e1.id = e2.id or public.sim__compat(e1.shift, e1.modality, e2.shift, e2.modality) is not null)
    and not (q2.id = any (q1.distinct_ok)) and not (q1.id = any (q2.distinct_ok))
    and s.score >= case when coalesce(q1.root_id, q1.id) = coalesce(q2.root_id, q2.id) then 0.6 else 0.8 end;
$$;
-- O único caminho para criar um vínculo. Os simulados já precisam estar trancados.
create or replace function public.sim__link(p_question uuid, p_request uuid, p_by text)
returns void language plpgsql security definer set search_path = public as $$
declare q public.sim_questions; r public.sim_requests; e public.sim_exams; o record;
begin
  select * into q from public.sim_questions where id = p_question for update;
  if not found then raise exception 'Questão não encontrada.'; end if;
  select * into r from public.sim_requests where id = p_request;
  if not found then raise exception 'Solicitação não encontrada.'; end if;
  select * into e from public.sim_exams where id = r.exam_id;
  if e.status = 'final' then raise exception 'Esta avaliação já foi finalizada.'; end if;
  if q.discipline_id <> r.discipline_id then raise exception 'A questão é de outra disciplina.'; end if;
  if q.hash is null then raise exception 'Escreva a questão antes de atribuir.'; end if;
  if exists (select 1 from public.sim_links where question_id = q.id and exam_id = e.id) then raise exception 'A questão já está nesta avaliação.'; end if;
  if exists (select 1 from public.sim_links l join public.sim_questions q2 on q2.id = l.question_id where l.exam_id = e.id and q2.hash = q.hash) then
    raise exception 'Uma cópia desta questão já está nesta avaliação.'; end if;
  if (select count(*) from public.sim_links where request_id = r.id) >= r.count then raise exception 'Esta solicitação já tem todas as questões pedidas.'; end if;
  for o in select e2.*, public.sim__compat(e2.shift, e2.modality, e.shift, e.modality) why, public.sim__exam_name(e2) label
    from public.sim_links l join public.sim_questions q2 on q2.id = l.question_id join public.sim_exams e2 on e2.id = l.exam_id
    where l.simulado_id = r.simulado_id and (q2.id = q.id or q2.hash = q.hash) loop
    if o.why is not null then raise exception '% Já usada em %.', o.why, o.label; end if;
  end loop;
  perform public.sim__member(r.simulado_id, q.id);
  insert into public.sim_links (simulado_id, question_id, request_id, exam_id, created_by) values (r.simulado_id, q.id, r.id, e.id, p_by);
  perform public.sim__log(r.simulado_id, q.id, r.id, 'link', p_by, public.sim__exam_name(e));
end $$;
create or replace function public.sim__unlink(p_question uuid, p_request uuid, p_by text)
returns void language plpgsql security definer set search_path = public as $$
declare e public.sim_exams;
begin
  select x.* into e from public.sim_exams x join public.sim_requests r on r.exam_id = x.id where r.id = p_request;
  if not found then raise exception 'Solicitação não encontrada.'; end if;
  if e.status = 'final' then raise exception 'Esta avaliação já foi finalizada.'; end if;
  delete from public.sim_links where question_id = p_question and request_id = p_request;
  if not found then raise exception 'A questão não está mais nesta avaliação.'; end if;
  perform public.sim__log(e.simulado_id, p_question, p_request, 'unlink', p_by, public.sim__exam_name(e));
end $$;
-- Grava o conteúdo. A assinatura é calculada aqui, nunca recebida de fora.
create or replace function public.sim__write(p_question uuid, p_version integer, p_content jsonb, p_status text, p_by text)
returns void language plpgsql security definer set search_path = public as $$
declare q public.sim_questions; h text;
begin
  perform public.sim__check_content(p_content);
  select * into q from public.sim_questions where id = p_question for update;
  if q.version <> p_version then raise exception 'Esta questão foi alterada em outro lugar. Recarregue para ver a versão atual.' using errcode = 'PT409'; end if;
  h := public.sim__hash(p_content);
  update public.sim_questions set content = p_content, hash = h, words = public.sim__words(p_content), status = p_status,
    version = version + 1, updated_at = now(), distinct_ok = case when h is distinct from q.hash then '{}' else distinct_ok end
    where id = p_question;
  if h is distinct from q.hash then
    update public.sim_questions set distinct_ok = array_remove(distinct_ok, p_question) where p_question = any (distinct_ok);
  end if;
end $$;
create or replace function public.sim__question(q public.sim_questions, p_light boolean default false)
returns jsonb language sql stable as $$
  select jsonb_build_object('id', q.id, 'owner', q.owner_token, 'author', q.author, 'disciplineId', q.discipline_id, 'discipline', q.discipline,
    'content', case when p_light then null else q.content end, 'hash', q.hash, 'status', q.status, 'note', q.note, 'originId', q.origin_id,
    'inBank', q.in_bank, 'version', q.version, 'updatedAt', q.updated_at, 'sentAt', q.sent_at, 'reviewedAt', q.reviewed_at, 'reviewedBy', q.reviewed_by);
$$;
create or replace function public.sim__exam(e public.sim_exams)
returns jsonb language sql stable as $$
  select jsonb_build_object('id', e.id, 'simuladoId', e.simulado_id, 'className', e.class_name, 'course', e.course, 'year', e.year, 'shift', e.shift,
    'modality', e.modality, 'status', e.status, 'docId', e.doc_id, 'finalizedAt', e.finalized_at, 'finalizedBy', e.finalized_by);
$$;
create or replace function public.sim__request(r public.sim_requests, p_name text)
returns jsonb language sql stable as $$
  select jsonb_build_object('id', r.id, 'simuladoId', r.simulado_id, 'examId', r.exam_id, 'disciplineId', r.discipline_id, 'discipline', r.discipline,
    'count', r.count, 'invite', r.invite_token, 'teacher', p_name, 'due', r.due, 'points', r.points, 'notes', r.notes);
$$;
create or replace function public.sim__link_json(l public.sim_links)
returns jsonb language sql stable as $$
  select jsonb_build_object('id', l.id, 'simuladoId', l.simulado_id, 'questionId', l.question_id, 'requestId', l.request_id, 'examId', l.exam_id, 'by', l.created_by, 'at', l.created_at);
$$;
-- Onde a questão já foi usada (histórico para o banco).
create or replace function public.sim__usage(p_question uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('simuladoId', s.id, 'simulado', s.title, 'exam', public.sim__exam_name(e), 'at', l.created_at) order by l.created_at desc), '[]'::jsonb)
  from public.sim_links l join public.sim_simulados s on s.id = l.simulado_id join public.sim_exams e on e.id = l.exam_id where l.question_id = p_question;
$$;
create or replace function public.sim__copy(p_question uuid, p_simulado uuid, p_owner text, p_author text)
returns uuid language plpgsql security definer set search_path = public as $$
declare n uuid;
begin
  insert into public.sim_questions (owner_token, author, discipline_id, discipline, content, hash, words, origin_id, root_id)
    select p_owner, p_author, discipline_id, discipline, content, hash, words, id, coalesce(root_id, id) from public.sim_questions where id = p_question
    returning id into n;
  if n is null then raise exception 'Questão não encontrada.'; end if;
  perform public.sim__member(p_simulado, n);
  return n;
end $$;

-- ---------- Professor convidado (chave do link, sem conta) ----------
-- Só as próprias solicitações e questões, e as questões que atendem as solicitações dele.
create or replace function public.collab_get(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare i public.question_invites; sims uuid[];
begin
  i := public.sim__invite(p_token);
  update public.question_invites set first_access_at = coalesce(first_access_at, now()), last_access_at = now() where token = i.token;
  select coalesce(array_agg(distinct simulado_id), '{}') into sims from public.sim_requests where invite_token = i.token;
  return jsonb_build_object('name', i.name, 'expiresAt', i.expires_at,
    'simulados', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'title', s.title, 'rev', s.rev) order by s.created_at desc) from public.sim_simulados s where s.id = any (sims)), '[]'::jsonb),
    'exams', coalesce((select jsonb_agg(public.sim__exam(e) - 'docId' - 'finalizedBy' order by e.shift, e.class_name, e.modality desc) from public.sim_exams e
      where e.id in (select exam_id from public.sim_requests where invite_token = i.token)
         or e.id in (select l.exam_id from public.sim_links l join public.sim_questions q on q.id = l.question_id where q.owner_token = i.token and l.simulado_id = any (sims))), '[]'::jsonb),
    'requests', coalesce((select jsonb_agg(public.sim__request(r, i.name) - 'invite' order by r.discipline, r.created_at) from public.sim_requests r where r.invite_token = i.token), '[]'::jsonb),
    'questions', coalesce((select jsonb_agg(public.sim__question(q) - 'owner' - 'reviewedBy' || jsonb_build_object('mine', q.owner_token is not distinct from i.token,
        'codes', (select coalesce(jsonb_object_agg(m.simulado_id, m.seq), '{}'::jsonb) from public.sim_members m where m.question_id = q.id and m.simulado_id = any (sims))) order by q.created_at)
      from public.sim_questions q where
        (q.owner_token = i.token and exists (select 1 from public.sim_members m where m.question_id = q.id and m.simulado_id = any (sims)))
        or q.id in (select l.question_id from public.sim_links l join public.sim_requests r on r.id = l.request_id where r.invite_token = i.token)), '[]'::jsonb),
    'links', coalesce((select jsonb_agg(public.sim__link_json(l) - 'by') from public.sim_links l where l.simulado_id = any (sims) and
        (l.request_id in (select id from public.sim_requests where invite_token = i.token) or l.question_id in (select id from public.sim_questions where owner_token = i.token))), '[]'::jsonb));
end $$;
-- Cria (p_version = 0) ou grava uma questão em elaboração.
create or replace function public.collab_save(p_token text, p_question uuid, p_version integer, p_simulado uuid, p_discipline text, p_content jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare i public.question_invites; q public.sim_questions; d text;
begin
  i := public.sim__invite(p_token);
  perform public.sim__lock(p_question, p_simulado);
  select * into q from public.sim_questions where id = p_question;
  if not found then
    select r.discipline into d from public.sim_requests r where r.simulado_id = p_simulado and r.discipline_id = p_discipline and r.invite_token = i.token limit 1;
    if d is null then raise exception 'Você não tem solicitação desta disciplina.'; end if;
    perform public.sim__check_content(p_content);
    insert into public.sim_questions (id, owner_token, author, discipline_id, discipline, content, hash, words)
      values (p_question, i.token, i.name, p_discipline, d, p_content, public.sim__hash(p_content), public.sim__words(p_content));
    perform public.sim__member(p_simulado, p_question);
    perform public.sim__log(p_simulado, p_question, null, 'create', i.name);
  else
    if q.owner_token is distinct from i.token then raise exception 'Esta questão é de outra pessoa.'; end if;
    if q.status not in ('draft', 'changes') then raise exception 'Esta questão já foi enviada. Reabra para editar.'; end if;
    if p_discipline is distinct from q.discipline_id then
      if exists (select 1 from public.sim_links where question_id = q.id) then raise exception 'Desvincule a questão das turmas antes de mudar a disciplina.'; end if;
      select r.discipline into d from public.sim_requests r where r.discipline_id = p_discipline and r.invite_token = i.token limit 1;
      if d is null then raise exception 'Você não tem solicitação desta disciplina.'; end if;
      update public.sim_questions set discipline_id = p_discipline, discipline = d where id = q.id;
    end if;
    perform public.sim__write(q.id, p_version, p_content, q.status, i.name);
    perform public.sim__log(null, q.id, null, 'save', i.name);
  end if;
  update public.question_invites set editing_at = coalesce(editing_at, now()), last_access_at = now() where token = i.token;
  return (select public.sim__question(x, true) from public.sim_questions x where x.id = p_question);
end $$;
create or replace function public.sim__request_of(p_token text, p_request uuid)
returns public.sim_requests language plpgsql stable security definer set search_path = public as $$
declare r public.sim_requests;
begin
  select * into r from public.sim_requests where id = p_request and invite_token = p_token;
  if not found then raise exception 'Esta solicitação não é sua.'; end if;
  return r;
end $$;
create or replace function public.collab_link(p_token text, p_question uuid, p_request uuid)
returns void language plpgsql security definer set search_path = public as $$
declare i public.question_invites; r public.sim_requests;
begin
  i := public.sim__invite(p_token);
  r := public.sim__request_of(i.token, p_request);
  if not exists (select 1 from public.sim_questions where id = p_question and (owner_token = i.token or (in_bank and status = 'approved'))) then
    raise exception 'Esta questão não está liberada para você.'; end if;
  perform public.sim__lock(p_question, r.simulado_id);
  perform public.sim__link(p_question, r.id, i.name);
end $$;
create or replace function public.collab_unlink(p_token text, p_question uuid, p_request uuid)
returns void language plpgsql security definer set search_path = public as $$
declare i public.question_invites; r public.sim_requests;
begin
  i := public.sim__invite(p_token);
  r := public.sim__request_of(i.token, p_request);
  perform public.sim__lock(p_question, r.simulado_id);
  perform public.sim__unlink(p_question, r.id, i.name);
end $$;
create or replace function public.sim__own(p_token text, p_question uuid)
returns public.sim_questions language plpgsql stable security definer set search_path = public as $$
declare q public.sim_questions;
begin
  select * into q from public.sim_questions where id = p_question and owner_token = p_token;
  if not found then raise exception 'Questão não encontrada.'; end if;
  return q;
end $$;
create or replace function public.collab_send(p_token text, p_question uuid)
returns void language plpgsql security definer set search_path = public as $$
declare i public.question_invites; q public.sim_questions; why text;
begin
  i := public.sim__invite(p_token);
  perform public.sim__lock(p_question);
  q := public.sim__own(i.token, p_question);
  if q.status not in ('draft', 'changes') then raise exception 'Esta questão já foi enviada.'; end if;
  why := public.sim__incomplete(q.content);
  if why is not null then raise exception '%', why; end if;
  if not exists (select 1 from public.sim_links where question_id = q.id) then raise exception 'Vincule a questão a pelo menos uma turma antes de enviar.'; end if;
  why := public.sim__conflict(q.id);
  if why is not null then raise exception '%', why; end if;
  update public.sim_questions set status = 'sent', sent_at = now(), updated_at = now() where id = q.id;
  perform public.sim__keep(q.id, 'Enviada', i.name);
  perform public.sim__log(null, q.id, null, 'sent', i.name);
end $$;
-- Volta a editar o que já foi enviado ou aprovado: precisa de nova revisão.
create or replace function public.collab_reopen(p_token text, p_question uuid)
returns void language plpgsql security definer set search_path = public as $$
declare i public.question_invites; q public.sim_questions;
begin
  i := public.sim__invite(p_token);
  perform public.sim__lock(p_question);
  q := public.sim__own(i.token, p_question);
  if q.status not in ('sent', 'approved') then return; end if;
  if q.in_bank then raise exception 'Esta questão está no banco de questões. Duplique para fazer uma versão sua.'; end if;
  update public.sim_questions set status = 'draft', updated_at = now() where id = q.id;
  perform public.sim__log(null, q.id, null, 'reopen', i.name);
end $$;
create or replace function public.collab_duplicate(p_token text, p_question uuid, p_simulado uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare i public.question_invites; n uuid;
begin
  i := public.sim__invite(p_token);
  if not exists (select 1 from public.sim_requests r join public.sim_questions q on q.discipline_id = r.discipline_id
                 where r.simulado_id = p_simulado and r.invite_token = i.token and q.id = p_question
                   and (q.owner_token = i.token or (q.in_bank and q.status = 'approved'))) then
    raise exception 'Esta questão não está liberada para você neste simulado.'; end if;
  perform public.sim__lock(p_question, p_simulado);
  n := public.sim__copy(p_question, p_simulado, i.token, i.name);
  perform public.sim__log(p_simulado, n, null, 'duplicate', i.name);
  return n;
end $$;
create or replace function public.collab_delete(p_token text, p_question uuid)
returns void language plpgsql security definer set search_path = public as $$
declare i public.question_invites; q public.sim_questions; s uuid;
begin
  i := public.sim__invite(p_token);
  perform public.sim__lock(p_question);
  q := public.sim__own(i.token, p_question);
  if q.status not in ('draft', 'changes') then raise exception 'Só dá para excluir questões em elaboração.'; end if;
  if exists (select 1 from public.sim_links l join public.sim_exams e on e.id = l.exam_id where l.question_id = q.id and e.status = 'final') then
    raise exception 'Esta questão está em uma avaliação finalizada.'; end if;
  for s in select simulado_id from public.sim_members where question_id = q.id loop
    perform public.sim__log(s, q.id, null, 'delete', i.name);
  end loop;
  delete from public.sim_questions where id = q.id;
end $$;
-- Banco: questões liberadas pelo organizador e as do próprio professor, só nas disciplinas dele.
create or replace function public.collab_bank(p_token text, p_discipline text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare i public.question_invites;
begin
  i := public.sim__invite(p_token);
  if not exists (select 1 from public.sim_requests where invite_token = i.token and discipline_id = p_discipline) then raise exception 'Você não tem solicitação desta disciplina.'; end if;
  return coalesce((select jsonb_agg(public.sim__question(q) - 'owner' - 'reviewedBy' || jsonb_build_object('mine', q.owner_token is not distinct from i.token, 'usage', public.sim__usage(q.id)) order by q.updated_at desc)
    from (select * from public.sim_questions where discipline_id = p_discipline and hash is not null
      and ((in_bank and status = 'approved') or owner_token = i.token) order by updated_at desc limit 200) q), '[]'::jsonb);
end $$;

-- ---------- Organizador (conta de editor) ----------
create or replace function public.sim_list()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public.sim__editor();
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'title', title, 'rev', rev, 'createdAt', created_at, 'updatedAt', updated_at) order by created_at desc) from public.sim_simulados), '[]'::jsonb);
end $$;
-- Tudo de um simulado. p_light: sem o texto das questões (para os resumos).
create or replace function public.sim_load(p_simulado uuid, p_light boolean default false)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public.sim__editor();
  if not exists (select 1 from public.sim_simulados where id = p_simulado) then return null; end if;
  return jsonb_build_object(
    'simulado', (select jsonb_build_object('id', id, 'title', title, 'rev', rev) from public.sim_simulados where id = p_simulado),
    'exams', coalesce((select jsonb_agg(public.sim__exam(e) order by position(e.shift in 'MVNI'), e.year, e.course, e.class_name, e.modality desc) from public.sim_exams e where e.simulado_id = p_simulado), '[]'::jsonb),
    'requests', coalesce((select jsonb_agg(public.sim__request(r, i.name) order by r.discipline, r.created_at) from public.sim_requests r left join public.question_invites i on i.token = r.invite_token where r.simulado_id = p_simulado), '[]'::jsonb),
    'questions', coalesce((select jsonb_agg(public.sim__question(q, p_light) || jsonb_build_object('seq', m.seq) order by m.seq) from public.sim_members m join public.sim_questions q on q.id = m.question_id where m.simulado_id = p_simulado), '[]'::jsonb),
    'links', coalesce((select jsonb_agg(public.sim__link_json(l) order by l.created_at) from public.sim_links l where l.simulado_id = p_simulado), '[]'::jsonb),
    'doubts', case when p_light then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('a', a, 'b', b, 'score', score)) from public.sim__doubts(p_simulado)), '[]'::jsonb) end,
    'events', case when p_light then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('questionId', question_id, 'requestId', request_id, 'kind', kind, 'by', by_name, 'note', note, 'at', at) order by id desc)
      from (select * from public.sim_events where simulado_id = p_simulado order by id desc limit 400) x), '[]'::jsonb) end);
end $$;
create or replace function public.sim_rev(p_simulado uuid)
returns bigint language plpgsql stable security definer set search_path = public as $$
begin
  perform public.sim__editor();
  return (select rev from public.sim_simulados where id = p_simulado);
end $$;
-- Cria ou altera o simulado. Só sai o que vier em removedExams e removedRequests, e nunca o que já tem questão.
create or replace function public.sim_save(p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare who text; s uuid; x jsonb; e public.sim_exams; r public.sim_requests; n integer; dtitle text;
begin
  who := public.sim__editor();
  dtitle := btrim(coalesce(p->>'title', ''));
  if dtitle = '' then raise exception 'Dê um nome ao simulado.'; end if;
  s := coalesce((p->>'id')::uuid, gen_random_uuid());
  insert into public.sim_simulados (id, title, created_by) values (s, dtitle, who) on conflict (id) do nothing;
  perform public.sim__lock(null, s);
  update public.sim_simulados set title = dtitle where id = s;
  for x in select value from jsonb_array_elements(coalesce(p->'removedRequests', '[]'::jsonb)) loop
    select * into r from public.sim_requests where id = (x#>>'{}')::uuid and simulado_id = s;
    if not found then continue; end if;
    if exists (select 1 from public.sim_links where request_id = r.id) then
      raise exception '% já tem questão em %. Desvincule antes de tirar.', r.discipline, (select public.sim__exam_name(z) from public.sim_exams z where z.id = r.exam_id); end if;
    if (select status from public.sim_exams where id = r.exam_id) = 'final' then raise exception 'Esta avaliação já foi finalizada.'; end if;
    delete from public.sim_requests where id = r.id;
  end loop;
  for x in select value from jsonb_array_elements(coalesce(p->'removedExams', '[]'::jsonb)) loop
    select * into e from public.sim_exams where id = (x#>>'{}')::uuid and simulado_id = s;
    if not found then continue; end if;
    if e.status = 'final' or exists (select 1 from public.sim_links where exam_id = e.id) then raise exception '% já tem questões. Desvincule antes de tirar.', public.sim__exam_name(e); end if;
    delete from public.sim_exams where id = e.id;
  end loop;
  for x in select value from jsonb_array_elements(coalesce(p->'exams', '[]'::jsonb)) loop
    select * into e from public.sim_exams where id = (x->>'id')::uuid;
    if found then
      if e.simulado_id <> s then raise exception 'Avaliação de outro simulado.'; end if;
      if (e.class_name, e.course, e.year, e.shift, e.modality) is not distinct from (btrim(x->>'className'), coalesce(x->>'course', ''), coalesce(x->>'year', ''), x->>'shift', x->>'modality') then continue; end if;
      if e.status = 'final' then raise exception '% já foi finalizada.', public.sim__exam_name(e); end if;
      update public.sim_exams set class_name = btrim(x->>'className'), course = coalesce(x->>'course', ''), year = coalesce(x->>'year', ''), shift = x->>'shift', modality = x->>'modality' where id = e.id;
    else
      insert into public.sim_exams (id, simulado_id, class_name, course, year, shift, modality)
        values ((x->>'id')::uuid, s, btrim(x->>'className'), coalesce(x->>'course', ''), coalesce(x->>'year', ''), x->>'shift', x->>'modality');
    end if;
  end loop;
  for x in select value from jsonb_array_elements(coalesce(p->'requests', '[]'::jsonb)) loop
    if not exists (select 1 from public.sim_exams where id = (x->>'examId')::uuid and simulado_id = s) then raise exception 'Avaliação de outro simulado.'; end if;
    select * into r from public.sim_requests where id = (x->>'id')::uuid;
    if found then
      if r.simulado_id <> s then raise exception 'Solicitação de outro simulado.'; end if;
      select count(*) into n from public.sim_links where request_id = r.id;
      if (x->>'count')::int < n then raise exception '% já tem % questões atribuídas em %.', r.discipline, n, (select public.sim__exam_name(z) from public.sim_exams z where z.id = r.exam_id); end if;
      if (x->>'count')::int <> r.count and (select status from public.sim_exams where id = r.exam_id) = 'final' then raise exception 'Esta avaliação já foi finalizada.'; end if;
      update public.sim_requests set count = (x->>'count')::int, invite_token = nullif(x->>'invite', ''), due = nullif(x->>'due', '')::date,
        points = nullif(x->>'points', '')::numeric, notes = coalesce(x->>'notes', '') where id = r.id;
    else
      if (select status from public.sim_exams where id = (x->>'examId')::uuid) = 'final' then raise exception 'Esta avaliação já foi finalizada.'; end if;
      insert into public.sim_requests (id, simulado_id, exam_id, discipline_id, discipline, count, invite_token, due, points, notes)
        values ((x->>'id')::uuid, s, (x->>'examId')::uuid, x->>'disciplineId', x->>'discipline', (x->>'count')::int, nullif(x->>'invite', ''),
          nullif(x->>'due', '')::date, nullif(x->>'points', '')::numeric, coalesce(x->>'notes', ''));
    end if;
  end loop;
  perform public.sim__log(s, null, null, 'setup', who);
  return s;
end $$;
create or replace function public.sim_delete(p_simulado uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.sim__editor();
  delete from public.sim_simulados where id = p_simulado;
end $$;
-- Troca o professor ou o prazo de uma solicitação.
create or replace function public.sim_request_set(p_request uuid, p_patch jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare who text; r public.sim_requests;
begin
  who := public.sim__editor();
  select * into r from public.sim_requests where id = p_request;
  if not found then raise exception 'Solicitação não encontrada.'; end if;
  perform public.sim__lock(null, r.simulado_id);
  update public.sim_requests set invite_token = case when p_patch ? 'invite' then nullif(p_patch->>'invite', '') else invite_token end,
    due = case when p_patch ? 'due' then nullif(p_patch->>'due', '')::date else due end where id = r.id;
  perform public.sim__log(r.simulado_id, null, r.id, case when p_patch ? 'invite' then 'teacher' else 'due' end, who,
    case when p_patch ? 'invite' then coalesce((select name from public.question_invites where token = nullif(p_patch->>'invite', '')), 'Sem professor') else coalesce(p_patch->>'due', '') end);
end $$;
create or replace function public.sim_link(p_question uuid, p_request uuid, p_replace uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare who text; s uuid;
begin
  who := public.sim__editor();
  select simulado_id into s from public.sim_requests where id = p_request;
  perform public.sim__lock(p_question, s);
  -- Substituir: se a nova não puder entrar, a antiga continua (tudo numa transação).
  if p_replace is not null then perform public.sim__unlink(p_replace, p_request, who); end if;
  perform public.sim__link(p_question, p_request, who);
end $$;
create or replace function public.sim_unlink(p_question uuid, p_request uuid)
returns void language plpgsql security definer set search_path = public as $$
declare who text; s uuid;
begin
  who := public.sim__editor();
  select simulado_id into s from public.sim_requests where id = p_request;
  perform public.sim__lock(p_question, s);
  perform public.sim__unlink(p_question, p_request, who);
end $$;
-- O organizador corrige o texto: vale para todas as avaliações em aberto e pede nova aprovação.
create or replace function public.sim_edit(p_question uuid, p_version integer, p_content jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare who text; q public.sim_questions;
begin
  who := public.sim__editor();
  perform public.sim__lock(p_question);
  select * into q from public.sim_questions where id = p_question;
  if not found then raise exception 'Questão não encontrada.'; end if;
  perform public.sim__keep(q.id, 'Antes da edição', q.author);
  perform public.sim__write(q.id, p_version, p_content, case when q.status = 'approved' then 'sent' else q.status end, who);
  perform public.sim__keep(q.id, 'Editada pelo organizador', who);
  perform public.sim__log(null, q.id, null, 'edit', who);
end $$;
-- Aprova ou devolve. Questão parecida com outra em avaliação incompatível: só com confirmação do organizador.
create or replace function public.sim_review(p_question uuid, p_status text, p_note text default '', p_confirm boolean default false)
returns void language plpgsql security definer set search_path = public as $$
declare who text; q public.sim_questions; why text; near uuid[];
begin
  who := public.sim__editor();
  perform public.sim__lock(p_question);
  select * into q from public.sim_questions where id = p_question for update;
  if not found then raise exception 'Questão não encontrada.'; end if;
  if p_status = 'approved' then
    -- Uma já aprovada também passa por aqui, para o organizador confirmar que ela é diferente de outra parecida.
    if q.status not in ('sent', 'approved') then raise exception 'Só dá para aprovar questões enviadas para revisão.'; end if;
    why := coalesce(public.sim__incomplete(q.content), public.sim__conflict(q.id));
    if why is not null then raise exception '%', why; end if;
    select array_agg(distinct d.b) into near from public.sim_members m, public.sim__doubts(m.simulado_id, q.id) d where m.question_id = q.id;
    if near is not null and not p_confirm then
      raise exception 'Esta questão é muito parecida com outra usada em avaliação incompatível. Confirme que são diferentes para aprovar.' using errcode = 'PT422'; end if;
    update public.sim_questions set status = 'approved', note = '', reviewed_at = now(), reviewed_by = who, distinct_ok = distinct_ok || coalesce(near, '{}') where id = q.id;
    perform public.sim__keep(q.id, 'Aprovada', who);
  elsif p_status = 'changes' then
    if q.status not in ('sent', 'approved') then raise exception 'Só dá para devolver questões enviadas ou aprovadas.'; end if;
    if btrim(coalesce(p_note, '')) = '' then raise exception 'Escreva o que precisa mudar.'; end if;
    update public.sim_questions set status = 'changes', note = btrim(p_note), in_bank = false, reviewed_at = now(), reviewed_by = who where id = q.id;
  else raise exception 'Situação desconhecida.'; end if;
  perform public.sim__log(null, q.id, null, p_status, who, p_note);
end $$;
create or replace function public.sim_versions_of(p_question uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public.sim__editor();
  return coalesce((select jsonb_agg(jsonb_build_object('version', version, 'content', content, 'reason', reason, 'by', by_name, 'at', at) order by version desc) from public.sim_versions where question_id = p_question), '[]'::jsonb);
end $$;
-- Banco compartilhado com os professores.
create or replace function public.sim_bank(p_discipline text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public.sim__editor();
  return coalesce((select jsonb_agg(public.sim__question(q) || jsonb_build_object('usage', public.sim__usage(q.id)) order by q.updated_at desc)
    from (select * from public.sim_questions where status = 'approved' and hash is not null and (p_discipline is null or discipline_id = p_discipline) order by updated_at desc limit 400) q), '[]'::jsonb);
end $$;
create or replace function public.sim_bank_set(p_question uuid, p_on boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.sim__editor();
  update public.sim_questions set in_bank = p_on where id = p_question and (status = 'approved' or not p_on);
  if not found then raise exception 'Só questões aprovadas entram no banco.'; end if;
end $$;
create or replace function public.sim_bank_add(p_discipline_id text, p_discipline text, p_author text, p_content jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare who text; n uuid; h text; why text;
begin
  who := public.sim__editor();
  perform public.sim__check_content(p_content);
  why := public.sim__incomplete(p_content);
  if why is not null then raise exception '%', why; end if;
  h := public.sim__hash(p_content);
  if exists (select 1 from public.sim_questions where hash = h and in_bank and discipline_id = p_discipline_id) then raise exception 'Esta questão já está no banco compartilhado.'; end if;
  insert into public.sim_questions (author, discipline_id, discipline, content, hash, words, status, in_bank, reviewed_at, reviewed_by)
    values (coalesce(nullif(p_author, ''), 'Organização'), p_discipline_id, p_discipline, p_content, h, public.sim__words(p_content), 'approved', true, now(), who) returning id into n;
  return n;
end $$;
-- Liga a avaliação à prova montada no editor.
create or replace function public.sim_exam_doc(p_exam uuid, p_doc text)
returns void language plpgsql security definer set search_path = public as $$
declare who text; e public.sim_exams;
begin
  who := public.sim__editor();
  update public.sim_exams set doc_id = p_doc where id = p_exam and status = 'open' returning * into e;
  if not found then raise exception 'Esta avaliação já foi finalizada.'; end if;
  perform public.sim__log(e.simulado_id, null, null, 'doc', who, public.sim__exam_name(e));
end $$;
-- Finaliza: confere tudo e guarda a versão exata de cada questão. p_versions = {questão: versão} que está na prova montada.
create or replace function public.sim_finalize(p_exam uuid, p_versions jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare who text; e public.sim_exams; wanted integer; good integer; q record; why text;
begin
  who := public.sim__editor();
  select * into e from public.sim_exams where id = p_exam;
  if not found then raise exception 'Avaliação não encontrada.'; end if;
  perform public.sim__lock(null, e.simulado_id);
  select * into e from public.sim_exams where id = p_exam for update;
  if e.status = 'final' then raise exception 'Esta avaliação já foi finalizada.'; end if;
  select coalesce(sum(count), 0) into wanted from public.sim_requests where exam_id = e.id;
  select count(*) into good from public.sim_links l join public.sim_questions x on x.id = l.question_id where l.exam_id = e.id and x.status = 'approved';
  if wanted = 0 or good < wanted then raise exception 'Faltam questões aprovadas: % de %.', good, wanted; end if;
  for q in select x.id, x.version from public.sim_links l join public.sim_questions x on x.id = l.question_id where l.exam_id = e.id loop
    why := public.sim__conflict(q.id);
    if why is not null then raise exception '%', why; end if;
    if (p_versions->>q.id::text)::int is distinct from q.version then raise exception 'A prova montada está desatualizada. Use Atualizar questões e finalize de novo.'; end if;
    perform public.sim__keep(q.id, 'Avaliação finalizada', who);
  end loop;
  update public.sim_exams set status = 'final', finalized_at = now(), finalized_by = who,
    snapshot = (select jsonb_agg(jsonb_build_object('questionId', x.id, 'version', x.version, 'requestId', l.request_id, 'content', x.content)) from public.sim_links l join public.sim_questions x on x.id = l.question_id where l.exam_id = e.id)
    where id = e.id;
  perform public.sim__log(e.simulado_id, null, null, 'final', who, public.sim__exam_name(e));
end $$;
create or replace function public.sim_reopen_exam(p_exam uuid)
returns void language plpgsql security definer set search_path = public as $$
declare who text; e public.sim_exams;
begin
  who := public.sim__editor();
  update public.sim_exams set status = 'open', finalized_at = null, finalized_by = null where id = p_exam returning * into e;
  if not found then raise exception 'Avaliação não encontrada.'; end if;
  perform public.sim__log(e.simulado_id, null, null, 'reopen-exam', who, public.sim__exam_name(e));
end $$;

-- Permissões: por padrão ninguém executa; depois, só as funções de cada papel.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and (p.proname like 'sim\_%' or p.proname like 'collab\_%') loop
    execute 'revoke all on function ' || f.sig || ' from public, anon, authenticated';
    if f.proname like 'collab\_%' then execute 'grant execute on function ' || f.sig || ' to anon, authenticated';
    elsif f.proname not like 'sim\_\_%' then execute 'grant execute on function ' || f.sig || ' to authenticated'; end if;
  end loop;
end $$;

-- Horário de Brasília (GMT-3): um link "vale até" o fim do dia daqui, e não do dia de Londres.
alter function public.invite_get(text) set timezone = 'America/Sao_Paulo';
alter function public.invite_touch(text) set timezone = 'America/Sao_Paulo';
alter function public.invite_progress(text, jsonb) set timezone = 'America/Sao_Paulo';
alter function public.invite_submit(text, uuid, jsonb) set timezone = 'America/Sao_Paulo';
alter function public.invite_submit_parts(text, jsonb) set timezone = 'America/Sao_Paulo';
alter function public.invite__valid(text) set timezone = 'America/Sao_Paulo';
alter function public.sim__invite(text) set timezone = 'America/Sao_Paulo';

-- ▼▼▼ TROQUE PELOS E-MAILS DE VOCÊS (os mesmos usados para entrar no editor) ▼▼▼
insert into public.editors (email) values
  ('philiperd@gmail.com'),
  ('ojbarros@gmail.com')
on conflict do nothing;
