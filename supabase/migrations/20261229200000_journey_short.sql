-- Boop Admin: jornada enxuta (onboarding em 5 passos, ongoing em 4 por mês).
--
-- O catálogo novo está em `src/features/journey/catalog.ts`; aqui fica a cópia
-- mínima que o job dos avisos usa (`private.journey_steps`):
--
--   * `retired`: a tarefa saiu do processo. A linha fica, para as marcações
--     antigas continuarem válidas, e o job a ignora;
--   * nomes, ordem e prazos novos (um prazo só: compacto igual ao completo) e
--     duas tarefas novas, `persona` e `voice_skill`;
--   * acessos e materiais e o Instagram passam da Entrada para o Onboarding:
--     não travam mais o começo do briefing;
--   * `private.journey_facts` ganha os meses com a estratégia enviada e
--     aprovada, e a revisão mensal passa a ser a do mês anterior (é ele que
--     se fecha no começo do mês).
--
-- Aditivo para o código que está na main: uma coluna com padrão, linhas novas
-- e duas funções recriadas com a mesma assinatura.

alter table private.journey_steps add column retired boolean not null default false;

-- Tudo sai da frente (a ordem é única por fase); o que continua no processo
-- volta logo abaixo, no lugar novo.
update private.journey_steps set position = position + 100, retired = true where not retired;

insert into private.journey_steps (line, phase, position, step_key, name, actor, gate, auto, target_kind, target_full, target_compact, quarterly)
select l.line::public.journey_line, s.phase::public.journey_phase, s.position, s.step_key, s.name, s.actor, s.gate, s.auto,
       s.target_kind, s.target, s.target, false
  from (values ('social'), ('traffic')) l (line)
 cross join (values
   ('entry', 1, 'contract_signed', 'Assinar o contrato', 'client', true, null, 'business_days', 2),
   ('entry', 2, 'first_payment', 'Pagar a 1ª fatura', 'client', true, 'first_payment', 'business_days', 3),
   ('entry', 3, 'portal_access', 'Liberar o portal e dar boas-vindas', 'boop', false, 'portal_access', 'business_days', 3),
   ('renewal', 1, 'renewal_report', 'Montar o relatório do período', 'boop', false, null, 'business_days', 5),
   ('renewal', 2, 'renewal_proposal', 'Apresentar a proposta', 'boop', false, null, 'business_days', 10),
   ('renewal', 3, 'renewal_decision', 'Decidir se renova', 'client', true, null, 'business_days', 20),
   ('offboarding', 1, 'final_report', 'Entregar o relatório final', 'boop', false, null, 'business_days', 5),
   ('offboarding', 2, 'materials_delivered', 'Entregar os materiais', 'boop', false, null, 'business_days', 5),
   ('offboarding', 3, 'access_revoked', 'Encerrar os acessos', 'boop', true, null, 'business_days', 10)
 ) s (phase, position, step_key, name, actor, gate, auto, target_kind, target)
union all
select s.line::public.journey_line, s.phase::public.journey_phase, s.position, s.step_key, s.name, s.actor, s.gate, s.auto,
       s.target_kind, s.target, s.target, s.quarterly
  from (values
   -- Social: Briefing, Persona e voz, Estratégia e Primeiro mês.
   ('social', 'onboarding', 1, 'briefing_released', 'Liberar o briefing', 'boop', false, 'briefing_released', 'business_days', 1, false),
   ('social', 'onboarding', 2, 'briefing_submitted', 'Responder o briefing', 'client', false, 'briefing_submitted', 'business_days', 3, false),
   ('social', 'onboarding', 3, 'access_materials', 'Mandar acessos e materiais', 'client', false, null, 'business_days', 3, false),
   ('social', 'onboarding', 4, 'instagram_connected', 'Conectar o Instagram', 'client', false, 'instagram_connected', 'business_days', 3, false),
   ('social', 'onboarding', 5, 'briefing_meeting', 'Conversar 1 hora com o cliente', 'boop', false, 'briefing_meeting', 'business_days', 4, false),
   ('social', 'onboarding', 6, 'analysis', 'Fazer o estudo 360', 'boop', false, null, 'business_days', 5, false),
   ('social', 'onboarding', 7, 'persona', 'Definir a persona', 'boop', false, null, 'business_days', 6, false),
   ('social', 'onboarding', 8, 'voice_skill', 'Definir a voz e criar a skill no Claude', 'boop', false, null, 'business_days', 6, false),
   ('social', 'onboarding', 9, 'quick_wins', 'Arrumar bio, link e destaques', 'boop', false, null, 'business_days', 6, false),
   ('social', 'onboarding', 10, 'content_strategy', 'Montar a estratégia do 1º mês', 'boop', false, 'strategy_sent', 'business_days', 7, false),
   ('social', 'onboarding', 11, 'strategy_approved', 'Aprovar a estratégia', 'client', true, 'strategy_approved', 'business_days', 9, false),
   ('social', 'onboarding', 12, 'production', 'Produzir os posts', 'boop', false, null, 'business_days', 12, false),
   ('social', 'onboarding', 13, 'pieces_approved', 'Aprovar os posts', 'client', false, null, 'business_days', 14, false),
   ('social', 'onboarding', 14, 'first_post', 'Programar tudo e publicar o primeiro', 'boop', true, 'first_post', 'business_days', 15, false),
   -- Social, todo mês: fechar, estratégia, produção e programar.
   ('social', 'ongoing', 1, 'monthly_report', 'Fechar o mês anterior', 'boop', false, 'monthly_review', 'month_day', 3, false),
   ('social', 'ongoing', 2, 'next_themes', 'Montar a estratégia do mês seguinte', 'boop', false, 'next_strategy_sent', 'month_day', 4, false),
   ('social', 'ongoing', 3, 'themes_approval', 'Aprovar a estratégia', 'client', false, 'next_strategy_approved', 'month_day', 7, false),
   ('social', 'ongoing', 4, 'month_production', 'Produzir os posts', 'boop', false, null, 'month_day', 12, false),
   ('social', 'ongoing', 5, 'pieces_approval', 'Aprovar os posts', 'client', false, null, 'month_day', 15, false),
   ('social', 'ongoing', 6, 'all_scheduled', 'Programar o mês seguinte', 'boop', true, null, 'month_day', 18, false),
   ('social', 'ongoing', 7, 'quarterly_meeting', 'Rever persona e voz com o cliente', 'boop', false, null, 'month_day', 28, true),
   -- Tráfego pago.
   ('traffic', 'onboarding', 1, 'ads_access', 'Dar acesso ao Meta e ao Google', 'client', false, null, 'business_days', 2, false),
   ('traffic', 'onboarding', 2, 'access_materials', 'Mandar acessos e materiais', 'client', false, null, 'business_days', 3, false),
   ('traffic', 'onboarding', 3, 'tracking_checked', 'Conferir pixel, eventos e UTM', 'boop', false, null, 'business_days', 4, false),
   ('traffic', 'onboarding', 4, 'ads_strategy', 'Montar a estratégia', 'boop', false, null, 'business_days', 6, false),
   ('traffic', 'onboarding', 5, 'creatives_approved', 'Aprovar os criativos', 'client', true, null, 'business_days', 8, false),
   ('traffic', 'onboarding', 6, 'prelaunch_checklist', 'Fazer o checklist pré-subida', 'boop', false, null, 'business_days', 9, false),
   ('traffic', 'onboarding', 7, 'launch', 'Subir as campanhas', 'boop', true, null, 'business_days', 10, false),
   ('traffic', 'onboarding', 8, 'learning', 'Acompanhar o aprendizado', 'boop', false, null, 'business_days', 30, false),
   ('traffic', 'ongoing', 1, 'monthly_report', 'Enviar o relatório do mês', 'boop', false, null, 'month_business_day', 10, false),
   ('traffic', 'ongoing', 2, 'next_budget', 'Aprovar a verba do mês seguinte', 'client', true, null, 'month_day', 25, false),
   ('traffic', 'ongoing', 3, 'weekly_optimization', 'Otimizar toda semana', 'boop', false, null, 'month_day', 28, false)
  ) s (line, phase, position, step_key, name, actor, gate, auto, target_kind, target, quarterly)
on conflict (line, step_key) do update
   set phase = excluded.phase, position = excluded.position, name = excluded.name, actor = excluded.actor, gate = excluded.gate,
       auto = excluded.auto, target_kind = excluded.target_kind, target_full = excluded.target_full,
       target_compact = excluded.target_compact, quarterly = excluded.quarterly, retired = false;

-- O que os dados dizem ----------------------------------------------------------

create or replace function private.journey_facts(p_client uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'deal_won', (
      select min(coalesce(d.closed_on, (d.updated_at at time zone 'America/Sao_Paulo')::date))
        from public.deals d
       where d.client_id = c.id and d.stage = 'won'
    ),
    'first_payment', (
      select min(e.paid_on)
        from public.finance_entries e
       where e.client_id = c.id and e.account = 'client_revenue' and e.paid_on is not null and not e.skipped
    ),
    'owner_defined', case when c.owner_id is not null then true end,
    'portal_access', (
      select min((m.created_at at time zone 'America/Sao_Paulo')::date)
        from public.client_members m
       where m.client_id = c.id
    ),
    'briefing_released', (
      select (b.released_at at time zone 'America/Sao_Paulo')::date
        from public.client_briefings b
       where b.client_id = c.id and b.status::text <> 'preparing'
    ),
    'briefing_submitted', (
      select (coalesce(b.submitted_at, b.updated_at) at time zone 'America/Sao_Paulo')::date
        from public.client_briefings b
       where b.client_id = c.id and b.status::text in ('submitted', 'immersion_done', 'document_sent', 'validated')
    ),
    'briefing_meeting', (
      select (coalesce(b.immersion_at, b.updated_at) at time zone 'America/Sao_Paulo')::date
        from public.client_briefings b
       where b.client_id = c.id and b.status::text in ('immersion_done', 'document_sent', 'validated')
    ),
    'instagram_connected', (
      select min((a.connected_at at time zone 'America/Sao_Paulo')::date)
        from public.social_accounts a
       where a.client_id = c.id and a.network = 'instagram' and a.status = 'connected'
    ),
    'first_post', (
      select min((p.published_at at time zone 'America/Sao_Paulo')::date)
        from public.content_posts p
       where p.client_id = c.id and p.published_at is not null
    ),
    'monthly_reviews', (
      select jsonb_agg(to_char(r.period, 'YYYY-MM') order by r.period)
        from public.client_reviews r
       where r.client_id = c.id and r.done
    ),
    -- Estratégia do mês: os meses já enviados ao cliente (qualquer situação
    -- depois do rascunho) e os que ele aprovou.
    'strategies_sent', (
      select jsonb_agg(to_char(s.month, 'YYYY-MM') order by s.month)
        from public.content_strategies s
       where s.client_id = c.id and s.status::text <> 'draft'
    ),
    'strategies_approved', (
      select jsonb_agg(to_char(s.month, 'YYYY-MM') order by s.month)
        from public.content_strategies s
       where s.client_id = c.id and s.status::text in ('approved', 'closed')
    ),
    -- Fim do contrato: o último mês das recorrências de receita que ainda
    -- valem, se todas têm data de fim.
    'contract_ends_on', (
      select case when bool_or(r.ends_on is null) then null
                  else (date_trunc('month', max(r.ends_on)) + interval '1 month - 1 day')::date end
        from public.finance_recurrences r
       where r.client_id = c.id
         and r.account = 'client_revenue'
         and (r.ends_on is null or r.ends_on >= date_trunc('month', (now() at time zone 'America/Sao_Paulo'))::date)
    )
  ))
    from public.clients c
   where c.id = p_client;
$$;

-- As tarefas que faltam -----------------------------------------------------------

-- A mesma conta de evaluateJourney (logic.ts), agora sem as tarefas que saíram.
create or replace function private.journey_pending_steps(p_today date)
returns table (
  journey_id uuid,
  client_id uuid,
  line public.journey_line,
  phase public.journey_phase,
  round text,
  step_position integer,
  step_key text,
  step_name text,
  actor text,
  due_on date
)
language sql
stable
security definer
set search_path = ''
as $$
  with journeys as (
    select j.*, private.journey_round(j.phase, j.phase_started_on, p_today) as round,
           coalesce(private.journey_facts(j.client_id), '{}'::jsonb) as facts
      from public.client_journeys j
      join public.clients c on c.id = j.client_id and c.active
     where j.ended_on is null
  ),
  steps as (
    select j.id as journey_id, j.client_id, j.line, j.phase, j.round, j.facts, j.phase_started_on,
           s.position, s.step_key, s.name, s.actor, s.auto, s.target_kind, s.quarterly,
           private.journey_step_due(s.target_kind, s.target_full, s.target_compact, j.mode, j.phase_started_on, p_today) as due_on,
           m.state as mark_state
      from journeys j
      join private.journey_steps s on s.line = j.line and s.phase = j.phase and not s.retired
      left join public.journey_marks m on m.journey_id = j.id and m.step_key = s.step_key and m.round = j.round
  )
  select s.journey_id, s.client_id, s.line, s.phase, s.round, s.position, s.step_key, s.name, s.actor, s.due_on
    from steps s
   where (not s.quarterly or extract(month from p_today) in (3, 6, 9, 12))
     and (s.phase <> 'ongoing' or s.target_kind = 'business_days' or s.due_on >= s.phase_started_on)
     and case
           when s.mark_state = 'open' then true
           when s.mark_state is not null then false
           when s.auto is null then true
           when s.auto = 'monthly_review' then
             not coalesce(s.facts -> 'monthly_reviews' ? to_char(p_today - interval '1 month', 'YYYY-MM'), false)
           when s.auto = 'strategy_sent' then s.facts -> 'strategies_sent' is null
           when s.auto = 'strategy_approved' then s.facts -> 'strategies_approved' is null
           when s.auto = 'next_strategy_sent' then
             not coalesce(s.facts -> 'strategies_sent' ? to_char(p_today + interval '1 month', 'YYYY-MM'), false)
           when s.auto = 'next_strategy_approved' then
             not coalesce(s.facts -> 'strategies_approved' ? to_char(p_today + interval '1 month', 'YYYY-MM'), false)
           else s.facts ->> s.auto is null
         end;
$$;
