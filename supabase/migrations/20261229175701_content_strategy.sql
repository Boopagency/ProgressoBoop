-- Boop Admin: estratégia do mês (primeira versão).
--
-- Uma estratégia por cliente e por mês: objetivo, público, o que será medido
-- e a ideia de cada semana. Três etapas fixas (descobrir, confiar e chamar),
-- com o nome que o cliente usar e o mini sucesso de cada uma, os modelos do mês
-- (React, tela dividida, podcast…) e cada post ligado a uma etapa, a uma semana
-- e a um modelo, com o motivo de existir.
--
--   * `content_strategies`: a estratégia. Situações: rascunho → aguardando
--     aprovação → ajuste pedido → aprovada → encerrada. A equipe envia,
--     encerra e reabre; aprovar e pedir ajuste é só do cliente. Mudar o
--     objetivo, o público ou a ideia de uma semana depois do ok volta para
--     aprovação (trigger); o resto, não;
--   * `content_strategy_reviews`: cada resposta do cliente, com quem, quando e
--     os comentários na parte exata (`part`). Só a função do portal grava;
--   * `content_posts.strategy_*`: a ligação do post. Aprovar a estratégia não
--     mexe na etapa do post, e trocar a data do post não mexe na estratégia;
--   * `portal_strategies` e `portal_review_strategy`: o portal (o cliente nunca
--     vê rascunho). A equipe recebe o aviso de sempre (client_approval ou
--     client_change_request); o cliente ganha o aviso `strategy_review`.
--
-- Aditivo para o código que está na main: dois tipos, duas tabelas, cinco
-- colunas vazias em `content_posts`, um tipo de aviso e funções novas.

-- Tipos -----------------------------------------------------------------------

create type public.strategy_status as enum (
  'draft', 'awaiting_approval', 'changes_requested', 'approved', 'closed'
);
create type public.strategy_stage as enum ('discover', 'trust', 'call');

alter type public.client_notification_kind add value if not exists 'strategy_review';

-- Tabelas ---------------------------------------------------------------------

create table public.content_strategies (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  -- O mês, pelo primeiro dia.
  month date not null check (extract(day from month) = 1),
  status public.strategy_status not null default 'draft',
  objective text check (char_length(objective) <= 2000),
  audience text check (char_length(audience) <= 2000),
  -- O que será medido.
  measures text check (char_length(measures) <= 2000),
  -- A ideia de cada semana, na ordem (4 ou 5 semanas: monthWeeks em
  -- src/features/strategy/logic.ts).
  week_ideas text[] not null default '{}'
    check (cardinality(week_ideas) <= 5 and char_length(array_to_string(week_ideas, '')) <= 5000),
  -- O nome das três etapas fixas, que pode mudar por cliente.
  discover_name text not null default 'Descobrir' check (char_length(trim(discover_name)) between 1 and 40),
  trust_name text not null default 'Confiar' check (char_length(trim(trust_name)) between 1 and 40),
  call_name text not null default 'Chamar' check (char_length(trim(call_name)) between 1 and 40),
  -- O mini sucesso de cada etapa: o sinal de que ela funcionou.
  discover_goal text check (char_length(discover_goal) <= 300),
  trust_goal text check (char_length(trust_goal) <= 300),
  call_goal text check (char_length(call_goal) <= 300),
  -- Os modelos escolhidos para o mês (React, tela dividida, podcast…).
  models text[] not null default '{}'
    check (cardinality(models) <= 10 and char_length(array_to_string(models, '')) <= 400),
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (client_id, month)
);
comment on table public.content_strategies is
  'Estratégia do mês de cada cliente: objetivo, público, o que medir, ideia de cada semana, nome e mini sucesso das etapas, modelos e situação.';

create index content_strategies_month_idx on public.content_strategies (month);
create index content_strategies_created_by_idx on public.content_strategies (created_by);

create table public.content_strategy_reviews (
  id uuid primary key default gen_random_uuid(),
  strategy_id uuid not null references public.content_strategies (id) on delete cascade,
  decision public.client_approval_result not null,
  -- [{ "part": "objective", "body": "..." }], conferidos por portal_review_strategy.
  comments jsonb not null default '[]'::jsonb check (jsonb_typeof(comments) = 'array'),
  author_id uuid references auth.users (id) on delete set null,
  -- O nome no momento.
  author_name text not null check (char_length(author_name) <= 120),
  created_at timestamptz not null default now()
);
comment on table public.content_strategy_reviews is
  'Respostas do cliente à estratégia do mês (aprovou ou pediu ajuste), com quem, quando e os comentários por parte.';

create index content_strategy_reviews_strategy_id_idx on public.content_strategy_reviews (strategy_id, created_at desc);
create index content_strategy_reviews_author_id_idx on public.content_strategy_reviews (author_id);

alter table public.content_posts
  add column strategy_id uuid references public.content_strategies (id) on delete set null,
  add column strategy_stage public.strategy_stage,
  add column strategy_week smallint check (strategy_week between 1 and 5),
  -- Por que este post existe.
  add column strategy_reason text check (char_length(strategy_reason) <= 1000),
  -- O modelo da peça (React, tela dividida, podcast…).
  add column strategy_model text check (char_length(trim(strategy_model)) between 1 and 40),
  -- Ligado é ligado por inteiro: a etapa e a semana.
  add constraint content_posts_strategy_link_check check (
    (strategy_id is null) = (strategy_stage is null) and (strategy_id is null) = (strategy_week is null)
  );

create index content_posts_strategy_id_idx on public.content_posts (strategy_id);

-- Regras ----------------------------------------------------------------------

-- "Estratégia de janeiro" (título dos avisos).
create function private.strategy_title(p_month date)
returns text
language sql
immutable
set search_path = ''
as $$
  select 'Estratégia de ' || (array[
    'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
    'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
  ])[extract(month from p_month)::integer];
$$;
revoke all on function private.strategy_title(date) from public;

-- Nasce rascunho; cliente, mês e autoria não mudam; pela API, a equipe só
-- envia, encerra e reabre (aprovar e pedir ajuste é da função do portal); e
-- mudar o objetivo, o público ou a ideia de uma semana depois do ok volta para
-- aprovação. Sem security definer: `current_user` diz se veio da API.
create function private.guard_content_strategy()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  from_api boolean := current_user in ('authenticated', 'anon');
  key_changed boolean;
begin
  if tg_op = 'INSERT' then
    if from_api then
      new.status := 'draft';
      new.created_by := (select auth.uid());
    end if;
    return new;
  end if;

  new.client_id := old.client_id;
  new.month := old.month;
  new.created_by := old.created_by;
  new.created_at := old.created_at;
  new.updated_at := clock_timestamp();
  key_changed := (new.objective, new.audience, new.week_ideas) is distinct from (old.objective, old.audience, old.week_ideas);

  if old.status = 'closed' and key_changed then
    raise exception 'strategy_closed' using errcode = 'P0001';
  end if;
  if from_api and new.status <> old.status and (old.status, new.status) not in (
    ('draft', 'awaiting_approval'),
    ('changes_requested', 'awaiting_approval'),
    ('approved', 'closed'),
    ('closed', 'approved')
  ) then
    raise exception 'invalid_status' using errcode = '22023';
  end if;
  if old.status = 'approved' and key_changed then
    new.status := 'awaiting_approval';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_content_strategy() from public;

create trigger guard_content_strategy before insert or update on public.content_strategies
  for each row execute function private.guard_content_strategy();

-- Entrou em "aguardando aprovação": avisa as contas do cliente. Saiu: os
-- avisos dela ficam lidos.
create function private.notify_client_strategy()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target text := '/portal/estrategia?cliente=' || new.client_id || '&mes=' || to_char(new.month, 'YYYY-MM');
begin
  if new.status = old.status then
    return null;
  end if;
  if new.status = 'awaiting_approval' then
    perform private.notify_client_members(
      new.client_id, (select auth.uid()), 'strategy_review', private.strategy_title(new.month),
      case
        when old.status = 'approved' then 'Mudou depois da sua aprovação'
        when old.status = 'changes_requested' then 'Com os ajustes que você pediu'
      end,
      target
    );
  elsif old.status = 'awaiting_approval' then
    update public.client_notifications n
       set read_at = now()
     where n.client_id = new.client_id
       and n.kind = 'strategy_review'
       and n.link = target
       and n.read_at is null;
  end if;
  return null;
end;
$$;
revoke all on function private.notify_client_strategy() from public;

create trigger notify_client_strategy after update on public.content_strategies
  for each row execute function private.notify_client_strategy();

-- A ligação do post: só com uma estratégia do mesmo cliente. Levar o post para
-- outro cliente (ou a estratégia sair) desfaz a ligação inteira.
create function private.sync_post_strategy()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.client_id <> old.client_id and new.strategy_id is not distinct from old.strategy_id then
    new.strategy_id := null;
  end if;
  if new.strategy_id is null then
    new.strategy_stage := null;
    new.strategy_week := null;
    new.strategy_reason := null;
    new.strategy_model := null;
  elsif not exists (
    select 1 from public.content_strategies s where s.id = new.strategy_id and s.client_id = new.client_id
  ) then
    raise exception 'strategy_not_found' using errcode = 'P0002';
  end if;
  return new;
end;
$$;
revoke all on function private.sync_post_strategy() from public;

create trigger sync_post_strategy
  before insert or update of client_id, strategy_id, strategy_stage, strategy_week, strategy_reason, strategy_model on public.content_posts
  for each row execute function private.sync_post_strategy();

-- RLS -------------------------------------------------------------------------
-- Só a equipe. O cliente passa pelas funções abaixo; as respostas dele ninguém
-- cria, muda nem apaga pela API.

alter table public.content_strategies enable row level security;
alter table public.content_strategy_reviews enable row level security;

create policy "equipe vê estratégias" on public.content_strategies
  for select to authenticated using ((select private.is_team_member()));
create policy "equipe cria estratégias" on public.content_strategies
  for insert to authenticated
  with check ((select private.is_team_member()) and created_by = (select auth.uid()));
create policy "equipe edita estratégias" on public.content_strategies
  for update to authenticated
  using ((select private.is_team_member())) with check ((select private.is_team_member()));

create policy "equipe vê respostas às estratégias" on public.content_strategy_reviews
  for select to authenticated using ((select private.is_team_member()));

-- Portal ----------------------------------------------------------------------

-- As estratégias do cliente (menos as em rascunho), da mais nova para a mais
-- antiga, com os posts ligados e as respostas. O post que ainda não chegou ao
-- cliente vai só com o plano (título, formato, data, modelo e motivo): sem imagem e
-- sem a etapa interna.
create function public.portal_strategies(target_client uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', s.id,
           'client_id', s.client_id,
           'month', s.month,
           'status', s.status,
           'objective', s.objective,
           'audience', s.audience,
           'measures', s.measures,
           'week_ideas', s.week_ideas,
           'discover_name', s.discover_name,
           'trust_name', s.trust_name,
           'call_name', s.call_name,
           'discover_goal', s.discover_goal,
           'trust_goal', s.trust_goal,
           'call_goal', s.call_goal,
           'models', s.models,
           'updated_at', s.updated_at,
           'posts', coalesce((
             select jsonb_agg(jsonb_build_object(
                      'id', p.id,
                      'title', p.title,
                      'format', p.format,
                      'publish_on', p.publish_on,
                      'publish_time', p.publish_time,
                      'stage', case when v.visible then p.stage else 'production' end,
                      'strategy_stage', p.strategy_stage,
                      'strategy_week', p.strategy_week,
                      'strategy_reason', p.strategy_reason,
                      'strategy_model', p.strategy_model,
                      'cover_path', case when v.visible then p.cover_path end,
                      'slides', case when v.visible then p.slides else '[]'::jsonb end,
                      'visible', v.visible
                    ))
               from public.content_posts p
              cross join lateral (select private.portal_visible_post(p.id, p.stage) as visible) v
              where p.strategy_id = s.id
           ), '[]'::jsonb),
           'reviews', coalesce((
             select jsonb_agg(jsonb_build_object(
                      'id', r.id,
                      'decision', r.decision,
                      'comments', r.comments,
                      'author_name', r.author_name,
                      'created_at', r.created_at
                    ))
               from public.content_strategy_reviews r
              where r.strategy_id = s.id
           ), '[]'::jsonb)
         ) order by s.month desc), '[]'::jsonb)
    from public.content_strategies s
    join public.clients c on c.id = s.client_id
   where s.client_id = target_client
     and c.active
     and s.client_id in (select private.my_client_ids())
     and s.status <> 'draft';
$$;

-- Aprovar ou pedir ajuste, com comentários na parte exata. `seen` é o
-- `updated_at` do que estava na tela: se a equipe mudou algo depois, o cliente
-- vê de novo antes de responder. Pedir ajuste precisa de um comentário.
create function public.portal_review_strategy(
  target_strategy uuid,
  decision text,
  seen timestamptz,
  comments jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  strategy public.content_strategies%rowtype;
  me_name text;
  notes jsonb;
  created uuid;
begin
  if decision is null or decision not in ('approve', 'changes') then
    raise exception 'invalid_decision' using errcode = '22023';
  end if;
  if jsonb_typeof(comments) is distinct from 'array' then
    raise exception 'invalid_comments' using errcode = '22023';
  end if;
  if jsonb_array_length(comments) > 50 or exists (
    select 1 from jsonb_array_elements(comments) as item (value)
     where jsonb_typeof(item.value) <> 'object'
        or coalesce(item.value ->> 'part', '') !~
           '^(general|objective|audience|measures|week_[1-5]|stage_(discover|trust|call)|post_[0-9a-f-]{36})$'
        or char_length(trim(coalesce(item.value ->> 'body', ''))) not between 1 and 2000
  ) then
    raise exception 'invalid_comments' using errcode = '22023';
  end if;
  if decision = 'changes' and jsonb_array_length(comments) = 0 then
    raise exception 'note_required' using errcode = '22023';
  end if;

  select * into strategy from public.content_strategies s where s.id = target_strategy for update;
  if not found
    or strategy.status = 'draft'
    or strategy.client_id not in (select private.my_client_ids())
    or not exists (select 1 from public.clients c where c.id = strategy.client_id and c.active)
  then
    raise exception 'strategy_not_found' using errcode = 'P0002';
  end if;
  if private.briefing_locked(strategy.client_id) then
    raise exception 'briefing_pending' using errcode = 'P0001';
  end if;
  if strategy.status <> 'awaiting_approval' then
    raise exception 'not_awaiting_approval' using errcode = 'P0001';
  end if;
  if strategy.updated_at is distinct from seen then
    raise exception 'strategy_changed' using errcode = 'P0001';
  end if;

  select left(cm.full_name, 120) into me_name
    from public.client_members cm
   where cm.user_id = me and cm.client_id = strategy.client_id;
  select coalesce(jsonb_agg(jsonb_build_object('part', item.value ->> 'part', 'body', trim(item.value ->> 'body')) order by item.position), '[]'::jsonb)
    into notes
    from jsonb_array_elements(comments) with ordinality as item (value, position);

  update public.content_strategies s
     set status = case when decision = 'approve' then 'approved' else 'changes_requested' end::public.strategy_status
   where s.id = strategy.id;

  insert into public.content_strategy_reviews (strategy_id, decision, comments, author_id, author_name)
  values (
    strategy.id,
    case when decision = 'approve' then 'approved' else 'changes' end::public.client_approval_result,
    notes, me, me_name
  )
  returning id into created;

  insert into public.notifications (user_id, kind, actor_id, actor_name, client_id, title, body, link)
  select p.id,
         case when decision = 'approve' then 'client_approval' else 'client_change_request' end::public.notification_kind,
         me, me_name, strategy.client_id, private.strategy_title(strategy.month),
         (select left(string_agg(note.value ->> 'body', ' · '), 280) from jsonb_array_elements(notes) as note (value)),
         '/estrategia?cliente=' || strategy.client_id || '&mes=' || to_char(strategy.month, 'YYYY-MM')
    from public.profiles p;
  return created;
end;
$$;

revoke execute on function public.portal_strategies(uuid) from public, anon;
grant execute on function public.portal_strategies(uuid) to authenticated;
revoke execute on function public.portal_review_strategy(uuid, text, timestamptz, jsonb) from public, anon;
grant execute on function public.portal_review_strategy(uuid, text, timestamptz, jsonb) to authenticated;
